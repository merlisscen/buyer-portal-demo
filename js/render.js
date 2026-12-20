/**
 * Безопасная отрисовка интерфейса.
 * Все текстовые данные вставляются строго через createTextNode и textContent.
 */

import { formatMoney, pluralize } from "./formatters.js";
import { icon } from "./icons.js";

function h(tag, attrs = null, ...children) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [key, value] of Object.entries(attrs)) {
      if (value === null || value === undefined || value === false) continue;
      if (key === "className") {
        node.className = String(value);
      } else if (key === "dataset") {
        for (const [dKey, dVal] of Object.entries(value)) {
          if (dVal !== null && dVal !== undefined) {
            node.dataset[dKey] = String(dVal);
          }
        }
      } else if (value === true) {
        node.setAttribute(key, "");
      } else {
        node.setAttribute(key, String(value));
      }
    }
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    if (child instanceof Node) {
      node.appendChild(child);
    } else {
      node.appendChild(document.createTextNode(String(child)));
    }
  }
  return node;
}

function makeStatus(text, tone) {
  return h(
    "span",
    { className: `status-val tone-${tone}` },
    h("span", { className: "status-dot", "aria-hidden": "true" }),
    text,
  );
}

function makeStamp(text, tone) {
  return h("span", { className: `stamp tone-${tone}` }, text);
}

function buildProgressBar(view) {
  const aria = {
    role: "progressbar",
    "aria-valuenow": view.progressPct,
    "aria-valuemin": "0",
    "aria-valuemax": "100",
    "aria-label": `Подобрано ${view.matchedCount} из ${view.totalCount} позиций`,
  };

  if (view.totalCount > 0 && view.totalCount <= 24) {
    const isNone = view.matchedCount === 0;
    return h(
      "div",
      { className: "seg-bar", ...aria },
      ...view.items.map((item) => {
        const isMatched = item.status === "matched";
        const cls = isMatched ? "seg is-matched" : isNone ? "seg is-empty" : "seg is-pending";
        const stateText = isMatched ? "подобрана" : "ожидает подбора";
        return h("span", { className: cls, title: `№${item.id}: ${item.clientName} — ${stateText}` });
      }),
    );
  }

  const ratio = view.totalCount > 0 ? view.matchedCount / view.totalCount : 0;
  return h(
    "div",
    { className: "progress-track", ...aria },
    h("div", { className: "progress-fill", style: `transform: scaleX(${ratio})` }),
  );
}

export function renderDemoBar(container, noticeBox, noticeText, presets, activePreset) {
  const prevFocused = document.activeElement?.closest?.("#demo-presets [data-preset]")?.dataset.preset;

  container.replaceChildren(
    ...presets.map((preset) =>
      h(
        "button",
        {
          type: "button",
          className: "preset-btn",
          dataset: { preset: preset.id },
          "aria-pressed": String(preset.id === activePreset.id),
        },
        preset.label,
      ),
    ),
  );

  if (prevFocused) {
    for (const btn of container.querySelectorAll("[data-preset]")) {
      if (btn.dataset.preset === prevFocused) {
        btn.focus();
        break;
      }
    }
  }

  if (!activePreset.isBaseline && activePreset.demoNotice) {
    noticeText.textContent = activePreset.demoNotice;
    noticeBox.hidden = false;
  } else {
    noticeBox.hidden = true;
  }
}

export function renderHeader(titleNode, subtitleNode, badgesNode, warningNode, view) {
  titleNode.textContent = `Заявка №${view.number}`;
  const posWord = pluralize(view.totalCount, "позиция", "позиции", "позиций");
  subtitleNode.textContent =
    `${view.payer.name} · ${view.totalCount} ${posWord} · ` +
    `подобрано ${view.matchedCount} из ${view.totalCount}`;

  badgesNode.replaceChildren(
    h(
      "div",
      { className: "status-axis" },
      h("span", { className: "status-axis-label" }, "Обработка заявки"),
      makeStatus(view.processingMeta.label, view.processingMeta.tone),
    ),
    h(
      "div",
      { className: "status-axis" },
      h("span", { className: "status-axis-label" }, "Оплата"),
      makeStatus(view.paymentMeta.label, view.paymentMeta.tone),
    ),
  );

  if (view.dataMismatchWarning) {
    warningNode.textContent = view.dataMismatchWarning;
    warningNode.hidden = false;
  } else {
    warningNode.hidden = true;
  }
}

export function renderActionBanner(bannerNode, view) {
  const { preset, processingMeta } = view;
  bannerNode.className = `action-banner bar-${preset.actionTone}`;

  const jumpBtn = preset.showInvoiceJump
    ? h(
        "button",
        {
          type: "button",
          className: "btn btn-secondary btn-sm",
          dataset: { scrollInvoice: "true" },
        },
        icon("arrowDown", { size: 16 }),
        "К счёту",
      )
    : null;

  bannerNode.replaceChildren(
    h(
      "div",
      { className: "action-banner-body" },
      h("div", { className: "action-banner-title" }, preset.actionTitle),
      h("div", { className: "action-banner-text" }, preset.actionText),
      h("div", { className: "action-banner-next" }, `Что дальше: ${processingMeta.whatsNext}`),
    ),
    jumpBtn,
  );
}

export function renderStepper(listNode, view) {
  const currentIndex = view.steps.findIndex((step) => step.id === view.processingStatus);

  listNode.replaceChildren(
    ...view.steps.map((step, idx) => {
      const isDone = idx < currentIndex;
      const isCurrent = idx === currentIndex;
      const cls = isDone ? "step is-done" : isCurrent ? "step is-current" : "step is-upcoming";

      return h(
        "li",
        { className: cls, "aria-current": isCurrent ? "step" : null },
        h(
          "span",
          { className: "step-marker", "aria-hidden": "true" },
          isDone ? icon("check", { size: 16 }) : String(idx + 1),
        ),
        h(
          "div",
          { className: "step-body" },
          h("div", { className: "step-title" }, step.label),
          h("div", { className: "step-desc" }, step.desc),
        ),
      );
    }),
  );
}

export function renderSummaryAndInvoice(summaryNode, invoiceNode, view) {
  const isPartial = view.matchedCount > 0 && view.pendingCount > 0;
  const isNone = view.matchedCount === 0;
  const isFull = view.pendingCount === 0 && view.totalCount > 0;

  // --- Карточка «Итог» ---
  const summaryStatus = isFull
    ? makeStatus("Финальный", "ok")
    : isPartial
      ? makeStatus("Предварительный", "warn")
      : makeStatus("Не рассчитан", "neutral");

  const amountNode = isNone
    ? h("div", { className: "big-amount is-pending" }, "Ожидает расчёта")
    : h("div", { className: "big-amount" }, formatMoney(view.matchedTotalKopecks));

  let noteText = "";
  let noteCls = "note-line";
  if (isNone) {
    const phrase = pluralize(
      view.totalCount,
      "позиция ожидает",
      "позиции ожидают",
      "позиций ожидают",
    );
    noteText =
      `Все ${view.totalCount} ${phrase} подбора. ` +
      "Отсутствие суммы не означает, что товары бесплатны — цены появятся после ответа поставщиков.";
  } else if (isPartial) {
    const pendWord = pluralize(view.pendingCount, "позиция", "позиции", "позиций");
    noteText =
      `Итог может увеличиться: ${view.pendingCount} ${pendWord} ещё в подборе ` +
      "и не входит в сумму и счёт. Это не бесплатный товар и не ошибка.";
    noteCls = "note-line is-warn";
  } else {
    noteText = "Все позиции заявки подобраны и включены в расчёт — сумма больше не изменится";
    noteCls = "note-line is-ok";
  }

  summaryNode.replaceChildren(
    h(
      "div",
      { className: "info-card-head" },
      h("span", { className: "info-label" }, "Итог по оценённым"),
      summaryStatus,
    ),
    amountNode,
    h(
      "div",
      null,
      h(
        "div",
        { className: "progress-row" },
        h("span", null, `Подобрано ${view.matchedCount} из ${view.totalCount}`),
        h("span", { className: "mono" }, `${view.progressPct}%`),
      ),
      buildProgressBar(view),
    ),
    h(
      "div",
      { className: "meta-list" },
      h(
        "div",
        { className: "meta-row" },
        h("span", { className: "meta-key" }, "Срок отгрузки"),
        h("span", { className: "meta-val" }, view.etaSummary),
      ),
      h(
        "div",
        { className: "meta-row" },
        h("span", { className: "meta-key" }, "НДС"),
        h("span", { className: "meta-val" }, "Отдельно не начисляется"),
      ),
    ),
    h("p", { className: noteCls }, noteText),
  );

  // --- Карточка «Счёт» (оформлена как лист-документ) ---
  const inv = view.invoice;
  let sheetTone = "";
  let invStamp = makeStamp("Не выставлен", "neutral");
  let invCoverage = `0 из ${view.totalCount}`;
  let invAmountText = "После подбора";
  let invNote = "Счёт появится, когда менеджер подберёт первые позиции";
  let invNoteCls = "note-line";
  let downloadLabel = "Скачать PDF";

  if (inv.mode === "preliminary_unpaid") {
    sheetTone = "sheet-warn";
    invStamp = makeStamp("Предварительный", "warn");
    invCoverage = `${inv.pdfMatchedCount} из ${view.totalCount} (без №10)`;
    invAmountText = formatMoney(inv.pdfTotalKopecks);
    invNote = "Можно оплатить сейчас, чтобы запустить 9 позиций, или дождаться полного счёта";
  } else if (inv.mode === "preliminary_paid") {
    sheetTone = "sheet-ok";
    invStamp = makeStamp("Оплачен частично", "ok");
    invCoverage = `${inv.pdfMatchedCount} из ${view.totalCount} (без №10)`;
    invAmountText = formatMoney(inv.pdfTotalKopecks);
    invNote = "Этот счёт оплачен. После подбора №10 будет выставлен отдельный счёт на доплату.";
    invNoteCls = "note-line is-ok";
  } else if (inv.mode === "demo_updated_unpaid" || inv.mode === "demo_updated_paid") {
    const isPaid = inv.mode === "demo_updated_paid";
    sheetTone = isPaid ? "sheet-ok" : "sheet-orange";
    invStamp = isPaid ? makeStamp("Оплачен", "ok") : makeStamp("Ожидает оплаты", "orange");
    invCoverage = `В PDF: ${inv.pdfMatchedCount} из ${view.totalCount}`;
    invAmountText = formatMoney(view.matchedTotalKopecks);
    invNote =
      `Вложенный учебный PDF содержит только исходные ${inv.pdfMatchedCount} позиций ` +
      `(${formatMoney(inv.pdfTotalKopecks)}). В рабочей системе здесь будет обновлённый счёт на ` +
      `${formatMoney(view.matchedTotalKopecks)}.`;
    invNoteCls = "note-line is-warn";
    downloadLabel = "Скачать исходный PDF";
  }

  invoiceNode.className = `card info-card invoice-card ${sheetTone}`.trim();

  const actions = inv.isAvailable
    ? h(
        "div",
        { className: "invoice-actions" },
        h(
          "a",
          {
            className: "btn btn-primary",
            href: inv.url,
            download: inv.filename,
            dataset: { downloadPdf: "true", filename: inv.filename },
          },
          icon("download", { size: 16 }),
          h("span", null, downloadLabel),
        ),
        h(
          "a",
          {
            className: "btn btn-secondary",
            href: inv.url,
            target: "_blank",
            rel: "noopener noreferrer",
          },
          icon("external", { size: 16 }),
          h("span", null, "Открыть"),
        ),
      )
    : h(
        "div",
        { className: "invoice-actions" },
        h("button", { type: "button", className: "btn btn-primary", disabled: true }, "Счёт пока не готов"),
      );

  invoiceNode.replaceChildren(
    h(
      "div",
      { className: "info-card-head" },
      h(
        "span",
        { className: "info-label" },
        "Счёт ",
        inv.isAvailable ? h("span", { className: "mono" }, inv.number) : null,
      ),
      invStamp,
    ),
    h(
      "div",
      { className: "meta-list" },
      h(
        "div",
        { className: "meta-row" },
        h("span", { className: "meta-key" }, "Сумма"),
        h("span", { className: "meta-val is-strong" }, invAmountText),
      ),
      h(
        "div",
        { className: "meta-row" },
        h("span", { className: "meta-key" }, "Включено"),
        h("span", { className: "meta-val" }, invCoverage),
      ),
      h(
        "div",
        { className: "meta-row" },
        h("span", { className: "meta-key" }, "Поставщик"),
        h("span", { className: "meta-val" }, inv.supplierName),
      ),
      h(
        "div",
        { className: "meta-row" },
        h("span", { className: "meta-key" }, "Файл"),
        h("span", { className: inv.isAvailable ? "meta-val mono" : "meta-val" }, inv.isAvailable ? inv.filename : "—"),
      ),
    ),
    h("p", { className: invNoteCls }, invNote),
    actions,
    h("p", { className: "tiny-disclaimer" }, inv.note),
  );
}

export function renderRequisites(reqNode, view) {
  const payer = view.payer;

  reqNode.replaceChildren(
    h(
      "div",
      { className: "info-card-head" },
      h("span", { className: "info-label" }, "Покупатель и плательщик"),
      payer.isFictional ? h("span", { className: "info-meta-quiet" }, "Тестовые") : null,
    ),
    h("div", { className: "req-name" }, payer.name),
    h(
      "dl",
      { className: "req-grid" },
      h("dt", null, "ИНН"),
      h("dd", { className: "mono" }, payer.inn),
      h("dt", null, "КПП"),
      h("dd", { className: "mono" }, payer.kpp),
      h("dt", null, "E-mail"),
      h("dd", null, payer.email),
      h("dt", null, "Адрес"),
      h("dd", null, payer.address),
    ),
    h("p", { className: "tiny-disclaimer" }, payer.note || ""),
  );
}

export function renderFilterTabs(tabsNode, view, activeFilter) {
  const prevFocused = document.activeElement?.closest?.("#filter-tabs [data-filter]")?.dataset.filter;

  const tabs = [
    { id: "all", label: `Все (${view.totalCount})` },
    { id: "matched", label: `Подобраны (${view.matchedCount})` },
    { id: "pending", label: `Ожидают (${view.pendingCount})` },
  ];

  tabsNode.replaceChildren(
    ...tabs.map((tab) =>
      h(
        "button",
        {
          type: "button",
          className: "filter-tab",
          dataset: { filter: tab.id },
          "aria-pressed": String(tab.id === activeFilter),
        },
        tab.label,
      ),
    ),
  );

  if (prevFocused) {
    for (const btn of tabsNode.querySelectorAll("[data-filter]")) {
      if (btn.dataset.filter === prevFocused) {
        btn.focus();
        break;
      }
    }
  }
}

export function renderItems(tbody, tableWrap, emptyBox, totalsNode, filteredItems, view, isFiltered) {
  if (filteredItems.length === 0) {
    tbody.replaceChildren();
    tableWrap.hidden = true;
    emptyBox.hidden = false;
  } else {
    tableWrap.hidden = false;
    emptyBox.hidden = true;

    tbody.replaceChildren(
      ...filteredItems.map((item) => {
        const isMatched = item.status === "matched";

        const supplierRow = isMatched
          ? h(
              "div",
              { className: "item-supplier" },
              icon("cornerDownRight", { size: 16, className: "icon item-supplier-ico" }),
              h(
                "div",
                { className: "item-supplier-body" },
                h(
                  "div",
                  null,
                  h("span", { className: "item-supplier-label" }, "Предложено: "),
                  item.supplierName,
                ),
                h(
                  "div",
                  { className: "item-meta" },
                  item.supplierSku ? h("span", { className: "sku-code" }, item.supplierSku) : null,
                  item.isDemoEstimate ? h("span", { className: "inline-tag" }, "демо-оценка") : null,
                ),
              ),
            )
          : h(
              "div",
              { className: "item-supplier is-pending" },
              icon("cornerDownRight", { size: 16, className: "icon item-supplier-ico" }),
              h(
                "div",
                { className: "item-supplier-body" },
                h("span", { className: "item-supplier-label" }, "В подборе: "),
                "запрашиваем цену и наличие у поставщиков — не бесплатно и не входит в итог",
              ),
            );

        return h(
          "tr",
          { className: isMatched ? "item-row" : "item-row is-pending" },
          h("td", { className: "col-num" }, String(item.id)),
          h(
            "td",
            { className: "col-name" },
            h("div", { className: "item-client-name" }, item.clientName),
            supplierRow,
          ),
          h(
            "td",
            { className: "col-qty num", dataset: { label: "Количество" } },
            `${item.quantity}\u00A0${item.unit}`,
          ),
          h(
            "td",
            { className: "col-price num", dataset: { label: "Цена" } },
            isMatched
              ? formatMoney(item.unitPriceKopecks)
              : h("span", { className: "val-pending" }, "Уточняется"),
          ),
          h(
            "td",
            { className: "col-total num", dataset: { label: "Сумма" } },
            isMatched
              ? h("span", { className: "val-strong" }, formatMoney(item.lineTotalKopecks))
              : h("span", { className: "val-pending" }, "Не в итоге"),
          ),
          h(
            "td",
            { className: "col-eta", dataset: { label: "Срок отгрузки" } },
            isMatched
              ? item.shippingEta || "Уточняется"
              : h("span", { className: "val-pending" }, "После подбора"),
          ),
          h(
            "td",
            { className: "col-status" },
            isMatched ? makeStatus("Подобрана", "ok") : makeStatus("Ожидает подбора", "warn"),
          ),
        );
      }),
    );
  }

  const lines = [];

  if (isFiltered) {
    let shownMatched = 0;
    let shownTotal = 0;
    for (const item of filteredItems) {
      if (item.status === "matched" && Number.isInteger(item.lineTotalKopecks)) {
        shownMatched += 1;
        shownTotal += item.lineTotalKopecks;
      }
    }
    const label = `Показано по фильтру (${filteredItems.length}, оценённых: ${shownMatched})`;
    const val = shownMatched > 0 ? formatMoney(shownTotal) : "нет оценённых позиций";
    lines.push(
      h(
        "div",
        { className: "total-line is-sub" },
        h("span", null, label),
        h("span", { className: "val-strong num" }, val),
      ),
    );
  }

  const mainLabel =
    view.pendingCount > 0 && view.matchedCount > 0
      ? `Предварительный итог (${view.matchedCount} из ${view.totalCount} поз.)`
      : `Итого по заявке (${view.matchedCount} из ${view.totalCount} поз.)`;

  const mainVal =
    view.matchedCount > 0 ? formatMoney(view.matchedTotalKopecks) : "Ожидает расчёта";

  lines.push(
    h(
      "div",
      { className: "total-line is-main" },
      h("span", null, mainLabel),
      h("span", { className: "total-val" }, mainVal),
    ),
  );

  const hintText =
    view.pendingCount > 0
      ? `Без отдельного начисления НДС · не включено позиций в подборе: ${view.pendingCount}`
      : "Без отдельного начисления НДС · включены все позиции заявки";

  lines.push(h("div", { className: "total-line is-hint" }, hintText));
  totalsNode.replaceChildren(...lines);
}
