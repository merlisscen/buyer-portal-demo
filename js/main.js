/**
 * Точка входа: загрузка данных, состояние UI, тема, события и скачивание PDF.
 */

import { icon } from "./icons.js";
import { buildOrderView, filterItems, loadBaseOrder } from "./order-service.js";
import {
  renderActionBanner,
  renderDemoBar,
  renderFilterTabs,
  renderHeader,
  renderItems,
  renderRequisites,
  renderStepper,
  renderSummaryAndInvoice,
} from "./render.js";
import { DEFAULT_PRESET_ID, DEMO_PRESETS } from "./statuses.js";

const THEME_KEY = "buyer_portal_theme";

const dom = {
  themeToggle: document.getElementById("theme-toggle"),
  bootError: document.getElementById("boot-error"),
  appShell: document.getElementById("app-shell"),
  demoPresets: document.getElementById("demo-presets"),
  demoNotice: document.getElementById("demo-notice"),
  demoNoticeText: document.getElementById("demo-notice-text"),
  resetBaselineBtn: document.getElementById("reset-baseline-btn"),
  dataWarning: document.getElementById("data-warning"),
  orderTitle: document.getElementById("order-title"),
  orderSubtitle: document.getElementById("order-subtitle"),
  statusBadges: document.getElementById("status-badges"),
  actionBanner: document.getElementById("action-banner"),
  stepperList: document.getElementById("stepper-list"),
  summaryCard: document.getElementById("summary-card"),
  invoiceCard: document.getElementById("invoice-card"),
  requisitesCard: document.getElementById("requisites-card"),
  filterTabs: document.getElementById("filter-tabs"),
  searchInput: document.getElementById("search-input"),
  itemsTableWrap: document.getElementById("items-table-wrap"),
  itemsTbody: document.getElementById("items-tbody"),
  itemsEmpty: document.getElementById("items-empty"),
  resetFiltersBtn: document.getElementById("reset-filters-btn"),
  tableTotals: document.getElementById("table-totals"),
};

const state = {
  baseOrder: null,
  currentView: null,
  presetId: DEFAULT_PRESET_ID,
  filter: "all",
  query: "",
};

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  dom.themeToggle.setAttribute("aria-pressed", String(isDark));
  dom.themeToggle.replaceChildren(
    icon(isDark ? "sun" : "moon", { size: 16 }),
    document.createTextNode(isDark ? "Светлая тема" : "Тёмная тема"),
  );
}

function initTheme() {
  let saved = "light";
  try {
    const stored = window.localStorage.getItem(THEME_KEY);
    if (stored === "dark" || stored === "light") {
      saved = stored;
    }
  } catch (_) {
    // localStorage может быть недоступен в приватном режиме
  }
  applyTheme(saved);
}

function toggleTheme() {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(next);
  try {
    window.localStorage.setItem(THEME_KEY, next);
  } catch (_) {
    // игнорируем ошибку сохранения настройки
  }
}

/**
 * Принудительное скачивание PDF через Blob, чтобы браузеры (в частности Firefox)
 * сохраняли файл на диск, а не открывали встроенный просмотрщик.
 */
async function handlePdfDownload(link) {
  const url = link.getAttribute("href");
  const filename = link.dataset.filename || "invoice-demo.pdf";
  if (!url || link.dataset.busy === "true") return;

  link.dataset.busy = "true";
  link.setAttribute("aria-busy", "true");
  const labelNode = link.querySelector("span");
  const prevLabel = labelNode ? labelNode.textContent : "";
  if (labelNode) labelNode.textContent = "Скачиваем";

  try {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const buffer = await response.arrayBuffer();
    const blob = new Blob([buffer], { type: "application/octet-stream" });
    const objectUrl = URL.createObjectURL(blob);

    const tempLink = document.createElement("a");
    tempLink.href = objectUrl;
    tempLink.download = filename;
    tempLink.style.display = "none";
    document.body.appendChild(tempLink);
    tempLink.click();
    tempLink.remove();

    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  } catch (_) {
    window.open(url, "_blank", "noopener,noreferrer");
  } finally {
    delete link.dataset.busy;
    link.removeAttribute("aria-busy");
    if (labelNode) labelNode.textContent = prevLabel;
  }
}

function renderItemsOnly() {
  const view = state.currentView;
  if (!view) return;
  const filtered = filterItems(view.items, { filter: state.filter, query: state.query });
  const isFiltered = state.filter !== "all" || state.query.trim() !== "";
  renderFilterTabs(dom.filterTabs, view, state.filter);
  renderItems(
    dom.itemsTbody,
    dom.itemsTableWrap,
    dom.itemsEmpty,
    dom.tableTotals,
    filtered,
    view,
    isFiltered,
  );
}

function renderAll() {
  if (!state.baseOrder) return;
  const view = buildOrderView(state.baseOrder, state.presetId);
  state.currentView = view;

  renderDemoBar(dom.demoPresets, dom.demoNotice, dom.demoNoticeText, DEMO_PRESETS, view.preset);
  renderHeader(dom.orderTitle, dom.orderSubtitle, dom.statusBadges, dom.dataWarning, view);
  renderActionBanner(dom.actionBanner, view);
  renderStepper(dom.stepperList, view);
  renderSummaryAndInvoice(dom.summaryCard, dom.invoiceCard, view);
  renderRequisites(dom.requisitesCard, view);
  renderItemsOnly();
}

function bindEvents() {
  dom.themeToggle.addEventListener("click", toggleTheme);

  dom.demoPresets.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-preset]");
    if (!btn) return;
    const nextId = btn.dataset.preset;
    if (!nextId || nextId === state.presetId) return;
    state.presetId = nextId;
    state.filter = "all";
    renderAll();
  });

  dom.resetBaselineBtn.addEventListener("click", () => {
    state.presetId = DEFAULT_PRESET_ID;
    state.filter = "all";
    renderAll();
  });

  dom.actionBanner.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-scroll-invoice]");
    if (!btn) return;
    dom.invoiceCard.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  dom.invoiceCard.addEventListener("click", (event) => {
    const link = event.target.closest("[data-download-pdf]");
    if (!link) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    handlePdfDownload(link);
  });

  dom.filterTabs.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = btn.dataset.filter || "all";
    renderItemsOnly();
  });

  dom.searchInput.addEventListener("input", () => {
    state.query = dom.searchInput.value;
    renderItemsOnly();
  });

  dom.resetFiltersBtn.addEventListener("click", () => {
    state.filter = "all";
    state.query = "";
    dom.searchInput.value = "";
    renderItemsOnly();
  });
}

async function boot() {
  initTheme();
  bindEvents();

  if (window.location.protocol === "file:") {
    return;
  }

  try {
    state.baseOrder = await loadBaseOrder();
    dom.bootError.hidden = true;
    dom.appShell.hidden = false;
    renderAll();
  } catch (error) {
    dom.appShell.hidden = true;
    dom.bootError.textContent =
      `Ошибка загрузки данных заявки: ${error instanceof Error ? error.message : String(error)}`;
    dom.bootError.hidden = false;
  }
}

boot();
