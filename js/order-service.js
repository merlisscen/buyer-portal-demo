/**
 * Загрузка исходного JSON, пересчёт итогов (в копейках),
 * сборка представления под выбранный демо-пресет и фильтрация строк.
 */

import { resolveRelativeUrl, summarizeEtaRange } from "./formatters.js";
import {
  DEFAULT_PRESET_ID,
  DEMO_ITEM_10_MATCH,
  DEMO_PRESETS,
  PAYMENT_META,
  PROCESSING_META,
  PROCESSING_STEPS,
  SUPPLIER_NAME,
} from "./statuses.js";

export async function loadBaseOrder() {
  const response = await fetch("./data/order.json", { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Не удалось загрузить data/order.json (HTTP ${response.status}).`);
  }
  const data = await response.json();
  if (!data || !Array.isArray(data.items)) {
    throw new Error("Некорректный формат data/order.json: отсутствует список позиций.");
  }
  return data;
}

export function buildOrderView(baseOrder, presetId = DEFAULT_PRESET_ID) {
  const preset =
    DEMO_PRESETS.find((item) => item.id === presetId) ||
    DEMO_PRESETS.find((item) => item.id === DEFAULT_PRESET_ID);

  const items = baseOrder.items.map((raw) => {
    if (preset.itemsMode === "all_pending") {
      return {
        ...raw,
        supplierName: null,
        supplierSku: null,
        unitPriceKopecks: null,
        lineTotalKopecks: null,
        shippingEta: null,
        status: "pending",
        isDemoEstimate: false,
      };
    }

    if (preset.itemsMode === "all_matched_demo" && raw.status !== "matched") {
      const qty = Number(raw.quantity) || 0;
      return {
        ...raw,
        supplierName: DEMO_ITEM_10_MATCH.supplierName,
        supplierSku: DEMO_ITEM_10_MATCH.supplierSku,
        unitPriceKopecks: DEMO_ITEM_10_MATCH.unitPriceKopecks,
        lineTotalKopecks: qty * DEMO_ITEM_10_MATCH.unitPriceKopecks,
        shippingEta: DEMO_ITEM_10_MATCH.shippingEta,
        status: "matched",
        isDemoEstimate: true,
      };
    }

    return {
      ...raw,
      isDemoEstimate: false,
    };
  });

  let matchedCount = 0;
  let pendingCount = 0;
  let matchedTotalKopecks = 0;
  const etaList = [];

  for (const item of items) {
    if (item.status === "matched" && Number.isInteger(item.lineTotalKopecks)) {
      matchedCount += 1;
      matchedTotalKopecks += item.lineTotalKopecks;
      if (item.shippingEta) {
        etaList.push(item.shippingEta);
      }
    } else {
      pendingCount += 1;
    }
  }

  const totalCount = items.length;
  const progressPct = totalCount > 0 ? Math.round((matchedCount / totalCount) * 100) : 0;

  let dataMismatchWarning = "";
  if (preset.isBaseline) {
    if (
      matchedTotalKopecks !== baseOrder.totalKopecks ||
      matchedCount !== baseOrder.processedCount ||
      totalCount !== baseOrder.totalCount
    ) {
      dataMismatchWarning =
        "Внимание: расчётная сумма по строкам не совпала с итоговым полем в order.json. " +
        "Показан пересчёт по позициям.";
    }
  }

  const rawInvoice = baseOrder.invoice || {};
  const invoice = {
    number: rawInvoice.number || "—",
    filename: rawInvoice.filename || "invoice-demo.pdf",
    url: resolveRelativeUrl(rawInvoice.url || "./materials/invoice-demo.pdf"),
    note: rawInvoice.note || "Учебный счёт. Не для реальных платежей.",
    mode: preset.invoiceMode,
    isAvailable: preset.invoiceMode !== "unavailable",
    pdfTotalKopecks: baseOrder.totalKopecks,
    pdfMatchedCount: baseOrder.processedCount,
    supplierName: SUPPLIER_NAME,
  };

  return {
    number: baseOrder.number,
    payer: baseOrder.payer,
    processingNote: baseOrder.processingNote || "",
    preset,
    isBaseline: preset.isBaseline,
    processingStatus: preset.processingStatus,
    processingMeta: PROCESSING_META[preset.processingStatus],
    paymentStatus: preset.paymentStatus,
    paymentMeta: PAYMENT_META[preset.paymentStatus],
    steps: PROCESSING_STEPS,
    items,
    matchedCount,
    pendingCount,
    totalCount,
    progressPct,
    matchedTotalKopecks,
    etaSummary: summarizeEtaRange(etaList),
    invoice,
    dataMismatchWarning,
  };
}

export function filterItems(items, { filter = "all", query = "" } = {}) {
  const normalized = query.trim().toLowerCase();
  return items.filter((item) => {
    if (filter === "matched" && item.status !== "matched") return false;
    if (filter === "pending" && item.status !== "pending") return false;
    if (!normalized) return true;

    const haystack = [
      String(item.id),
      item.clientName || "",
      item.supplierName || "",
      item.supplierSku || "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalized);
  });
}
