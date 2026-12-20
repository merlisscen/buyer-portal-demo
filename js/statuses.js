/**
 * Справочник статусов (две независимые оси: обработка заявки и оплата)
 * и набор демонстрационных состояний для проверки интерфейса.
 */

export const DEFAULT_PRESET_ID = "partial_unpaid";

export const SUPPLIER_NAME = "ООО Учебный поставщик";

export const PROCESSING_STEPS = [
  { id: "accepted", label: "Принята", desc: "Зафиксирована" },
  { id: "matching", label: "Подбор", desc: "Запрос поставщикам" },
  { id: "partial", label: "Частично готова", desc: "Есть часть цен" },
  { id: "ready", label: "Все подобраны", desc: "Итог зафиксирован" },
  { id: "fulfillment", label: "В отгрузке", desc: "Сборка и доставка" },
  { id: "completed", label: "Завершена", desc: "Заказ получен" },
];

export const PROCESSING_META = {
  accepted: {
    label: "Принята",
    tone: "info",
    whatsNext: "Менеджер запросит цены и сроки у поставщиков",
  },
  matching: {
    label: "Идёт подбор",
    tone: "info",
    whatsNext: "По мере ответов поставщиков позиции появятся в таблице и откроется счёт",
  },
  partial: {
    label: "Частично готова",
    tone: "warn",
    whatsNext: "После подбора 10-й позиции обновим итог и при необходимости выставим счёт на доплату",
  },
  ready: {
    label: "Все подобраны",
    tone: "ok",
    whatsNext: "После поступления оплаты передадим заказ на сборку и отгрузку",
  },
  fulfillment: {
    label: "В отгрузке",
    tone: "info",
    whatsNext: "Сообщим, когда заказ будет готов к выдаче или передан в доставку",
  },
  completed: {
    label: "Завершена",
    tone: "ok",
    whatsNext: "История заявки и документы сохраняются в кабинете",
  },
};

export const PAYMENT_META = {
  not_issued: {
    label: "Счёт не выставлен",
    tone: "neutral",
  },
  unpaid: {
    label: "Не оплачено",
    tone: "orange",
  },
  partially_paid: {
    label: "Частично оплачено",
    tone: "warn",
  },
  paid: {
    label: "Оплачено",
    tone: "ok",
  },
};

/**
 * Условная демо-оценка для позиции №10. Используется только в демо-пресетах 10/10
 * и явно помечается в интерфейсе, чтобы не путать с исходными данными из order.json.
 */
export const DEMO_ITEM_10_MATCH = {
  supplierName: "Тройник ПВХ для наружной канализации DN160/110, 45°",
  supplierSku: "DEMO-010",
  unitPriceKopecks: 145000,
  shippingEta: "3-5 рабочих дней после оплаты",
};

export const DEMO_PRESETS = [
  {
    id: "matching_none",
    label: "0/10 · подбор",
    isBaseline: false,
    processingStatus: "matching",
    paymentStatus: "not_issued",
    itemsMode: "all_pending",
    invoiceMode: "unavailable",
    actionTone: "info",
    actionTitle: "Действий от вас пока не требуется",
    actionText: "Мы приняли список из 10 позиций и уже подбираем аналоги и цены у поставщиков",
    showInvoiceJump: false,
    demoNotice: "Демо-состояние: ранний этап подбора, все 10 позиций без цены, счёт ещё не выставлен",
  },
  {
    id: "partial_unpaid",
    label: "9/10 · не оплачено (исходная)",
    isBaseline: true,
    processingStatus: "partial",
    paymentStatus: "unpaid",
    itemsMode: "as_is",
    invoiceMode: "preliminary_unpaid",
    actionTone: "warn",
    actionTitle: "Счёт на 9 позиций готов — можно оплатить сейчас или дождаться десятой",
    actionText:
      "В счёт DEMO-853933 включены 9 подобранных позиций. Позиция №10 пока в подборе и в расчёт не входит.",
    showInvoiceJump: true,
    demoNotice: "",
  },
  {
    id: "partial_paid",
    label: "9/10 · оплачено частично",
    isBaseline: false,
    processingStatus: "partial",
    paymentStatus: "partially_paid",
    itemsMode: "as_is",
    invoiceMode: "preliminary_paid",
    actionTone: "info",
    actionTitle: "Оплата по 9 позициям получена — действий не требуется",
    actionText: "Подобранные позиции запущены в работу. По позиции №10 ждём ответ поставщика.",
    showInvoiceJump: false,
    demoNotice:
      "Демо-состояние: оплата (частично оплачено) и обработка (частично готова, 9 из 10) меняются независимо",
  },
  {
    id: "ready_unpaid",
    label: "10/10 · не оплачено",
    isBaseline: false,
    processingStatus: "ready",
    paymentStatus: "unpaid",
    itemsMode: "all_matched_demo",
    invoiceMode: "demo_updated_unpaid",
    actionTone: "orange",
    actionTitle: "Требуется действие: проверьте состав и оплатите счёт",
    actionText: "Все 10 позиций подобраны и оценены. После оплаты заказ уйдёт в отгрузку.",
    showInvoiceJump: true,
    demoNotice:
      "Демо-состояние: для позиции №10 добавлена условная демо-оценка (1 450 ₽ × 4 шт.), которой нет в исходном order.json",
  },
  {
    id: "fulfillment_paid",
    label: "10/10 · в отгрузке",
    isBaseline: false,
    processingStatus: "fulfillment",
    paymentStatus: "paid",
    itemsMode: "all_matched_demo",
    invoiceMode: "demo_updated_paid",
    actionTone: "ok",
    actionTitle: "Заявка оплачена и передана в отгрузку",
    actionText: "Действий не требуется. Ориентируйтесь на сроки отгрузки по каждой позиции ниже.",
    showInvoiceJump: false,
    demoNotice:
      "Демо-состояние: оплаченная заявка в отгрузке (позиция №10 заполнена условной демо-оценкой)",
  },
];
