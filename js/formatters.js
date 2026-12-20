/**
 * Вспомогательные функции форматирования чисел, склонений и безопасных URL.
 * Денежные расчёты в приложении ведутся в целых копейках, чтобы избежать ошибок float.
 */

export function formatMoney(kopecks, { forceKopecks = false } = {}) {
  if (typeof kopecks !== "number" || !Number.isFinite(kopecks)) {
    return "—";
  }
  const sign = kopecks < 0 ? "−" : "";
  const abs = Math.round(Math.abs(kopecks));
  const rub = Math.floor(abs / 100);
  const kop = abs % 100;
  const rubStr = String(rub).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00A0");

  if (kop === 0 && !forceKopecks) {
    return `${sign}${rubStr}\u00A0₽`;
  }
  return `${sign}${rubStr},${String(kop).padStart(2, "0")}\u00A0₽`;
}

export function pluralize(count, one, few, many) {
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

/**
 * Превращает путь вида "/materials/invoice-demo.pdf" в относительный "./materials/invoice-demo.pdf",
 * чтобы файл корректно открывался при публикации в подпапке GitHub Pages.
 */
export function resolveRelativeUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  if (lower.startsWith("javascript:") || lower.startsWith("data:") || trimmed.includes("://")) {
    return "";
  }
  if (trimmed.startsWith("./") || trimmed.startsWith("../")) {
    return trimmed;
  }
  if (trimmed.startsWith("/")) {
    return `.${trimmed}`;
  }
  return `./${trimmed}`;
}

/**
 * Собирает общую строку диапазона сроков отгрузки по набору подобранных позиций.
 */
export function summarizeEtaRange(etaList) {
  const unique = [...new Set(etaList.filter((item) => typeof item === "string" && item.trim()))];
  if (unique.length === 0) {
    return "Уточняется после подбора";
  }
  if (unique.length === 1) {
    return unique[0];
  }

  let minDays = Infinity;
  let maxDays = -Infinity;
  for (const text of unique) {
    const matches = text.match(/\d+/g);
    if (!matches) continue;
    for (const token of matches) {
      const value = Number(token);
      if (Number.isFinite(value)) {
        if (value < minDays) minDays = value;
        if (value > maxDays) maxDays = value;
      }
    }
  }

  if (!Number.isFinite(minDays) || !Number.isFinite(maxDays)) {
    return "См. по каждой позиции";
  }

  const afterPayment = unique.every((text) => text.toLowerCase().includes("после оплаты"));
  const suffix = afterPayment ? " после оплаты" : "";
  if (minDays === maxDays) {
    const word = pluralize(minDays, "рабочий день", "рабочих дня", "рабочих дней");
    return `${minDays} ${word}${suffix}`;
  }
  return `${minDays}–${maxDays} рабочих дней${suffix}`;
}
