"""Офлайн-проверка учебных данных, сумм, наличия PDF и базовой безопасности."""

from __future__ import annotations

import csv
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ORDER_JSON = ROOT / "data" / "order.json"
ORDER_CSV = ROOT / "data" / "order-items.csv"
INVOICE_PDF = ROOT / "materials" / "invoice-demo.pdf"


class TestBuyerPortalData(unittest.TestCase):
    def test_order_json_math_and_counts(self) -> None:
        order = json.loads(ORDER_JSON.read_text(encoding="utf-8-sig"))
        items = order["items"]
        self.assertEqual(order["number"], "853933")
        self.assertEqual(order["paymentStatus"], "unpaid")
        self.assertEqual(len(items), 10)
        self.assertEqual(order["totalCount"], 10)

        matched = [item for item in items if item["status"] == "matched"]
        pending = [item for item in items if item["status"] == "pending"]
        self.assertEqual(len(matched), 9)
        self.assertEqual(len(pending), 1)
        self.assertEqual(order["processedCount"], 9)

        total_kopecks = 0
        for item in matched:
            expected_line = item["quantity"] * item["unitPriceKopecks"]
            self.assertEqual(item["lineTotalKopecks"], expected_line, f"id={item['id']}")
            total_kopecks += item["lineTotalKopecks"]

        self.assertEqual(total_kopecks, 13178600)
        self.assertEqual(order["totalKopecks"], total_kopecks)

        p = pending[0]
        self.assertEqual(p["id"], 10)
        for field in (
            "supplierName",
            "supplierSku",
            "unitPriceKopecks",
            "lineTotalKopecks",
            "shippingEta",
        ):
            self.assertIsNone(p[field], f"Ожидалось None для pending.{field}")

    def test_csv_matches_json(self) -> None:
        order = json.loads(ORDER_JSON.read_text(encoding="utf-8-sig"))
        with ORDER_CSV.open("r", encoding="utf-8-sig", newline="") as fh:
            rows = list(csv.DictReader(fh))

        self.assertEqual(len(rows), len(order["items"]))
        for row, item in zip(rows, order["items"]):
            self.assertEqual(int(row["id"]), item["id"])
            self.assertEqual(row["clientName"], item["clientName"])
            self.assertEqual(row["supplierName"] or None, item["supplierName"])
            self.assertEqual(row["supplierSku"] or None, item["supplierSku"])
            self.assertEqual(int(row["quantity"]), item["quantity"])
            self.assertEqual(row["unit"], item["unit"])
            self.assertEqual(
                int(row["unitPriceKopecks"]) if row["unitPriceKopecks"] else None,
                item["unitPriceKopecks"],
            )
            self.assertEqual(
                int(row["lineTotalKopecks"]) if row["lineTotalKopecks"] else None,
                item["lineTotalKopecks"],
            )
            self.assertEqual(row["shippingEta"] or None, item["shippingEta"])
            self.assertEqual(row["status"], item["status"])

    def test_required_files_and_safety(self) -> None:
        required = [
            "index.html",
            "css/styles.css",
            "js/icons.js",
            "js/formatters.js",
            "js/statuses.js",
            "js/order-service.js",
            "js/render.js",
            "js/main.js",
            "README.md",
            "LICENSE",
        ]
        for rel in required:
            self.assertTrue((ROOT / rel).is_file(), f"Отсутствует файл: {rel}")

        for js_file in (ROOT / "js").glob("*.js"):
            text = js_file.read_text(encoding="utf-8")
            self.assertNotIn("innerHTML", text, f"Найден innerHTML в {js_file.name}")

        self_path = Path(__file__).resolve()
        for path in ROOT.rglob("*"):
            if not path.is_file() or path.resolve() == self_path:
                continue
            if ".git" in path.parts or path.suffix.lower() in {".pdf", ".pyc"}:
                continue
            text = path.read_text(encoding="utf-8", errors="ignore")
            self.assertNotIn("sslip.io", text, f"Найдена персональная ссылка в {path}")

    def test_invoice_pdf_present_and_valid(self) -> None:
        self.assertTrue(
            INVOICE_PDF.is_file(),
            "Не найден materials/invoice-demo.pdf. Скопируйте учебный PDF из архива задания.",
        )
        raw = INVOICE_PDF.read_bytes()
        self.assertGreater(len(raw), 100, "Файл materials/invoice-demo.pdf подозрительно маленький.")
        self.assertTrue(
            raw.startswith(b"%PDF-"),
            "Файл materials/invoice-demo.pdf не является корректным PDF.",
        )


if __name__ == "__main__":
    unittest.main()
