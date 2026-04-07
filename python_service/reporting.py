from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import datetime, UTC
from pathlib import Path
from typing import Any


class ReportingError(Exception):
    """Base exception for Python reporting failures."""


class PayloadValidationError(ReportingError):
    """Raised when the inbound payload does not have the expected shape."""


class FilePersistenceError(ReportingError):
    """Raised when a report cannot be written to disk."""


def ensure_directory(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def normalize_number(value: Any) -> int | float:
    if isinstance(value, (int, float)):
        return value
    try:
        numeric = float(value)
    except (TypeError, ValueError) as error:
        raise PayloadValidationError(f"Invalid numeric value: {value!r}") from error
    return int(numeric) if numeric.is_integer() else numeric


def summarize_statuses(orders: list[dict[str, Any]]) -> dict[str, int]:
    summary: dict[str, int] = {}
    for order in orders:
        status = str(order.get("status", "UNKNOWN")).upper()
        summary[status] = summary.get(status, 0) + 1
    return summary


@dataclass
class ReportContext:
    generated_at: str
    product_count: int
    order_count: int
    low_stock_threshold: int


class BaseReportService:
    def __init__(self, output_directory: Path) -> None:
        self.output_directory = ensure_directory(output_directory)

    def build_report(self, payload: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError

    def save_report(self, filename_prefix: str, report: dict[str, Any]) -> Path:
        timestamp = datetime.now(UTC).strftime("%Y%m%d-%H%M%S")
        filepath = self.output_directory / f"{filename_prefix}-{timestamp}.json"
        try:
            filepath.write_text(json.dumps(report, indent=2), encoding="utf-8")
        except OSError as error:
            raise FilePersistenceError(f"Could not save report to {filepath}") from error
        return filepath


class InventoryReportService(BaseReportService):
    def validate_payload(self, payload: dict[str, Any]) -> tuple[list[dict[str, Any]], list[dict[str, Any]], int]:
        products = payload.get("products")
        orders = payload.get("orders")
        threshold = payload.get("lowStockThreshold", 10)

        if not isinstance(products, list):
            raise PayloadValidationError("Payload must include a list of products")
        if not isinstance(orders, list):
            raise PayloadValidationError("Payload must include a list of orders")

        return products, orders, int(normalize_number(threshold))

    def build_context(self, products: list[dict[str, Any]], orders: list[dict[str, Any]], threshold: int) -> ReportContext:
        return ReportContext(
            generated_at=datetime.now(UTC).isoformat(),
            product_count=len(products),
            order_count=len(orders),
            low_stock_threshold=threshold,
        )

    def build_low_stock_items(self, products: list[dict[str, Any]], threshold: int) -> list[dict[str, Any]]:
        low_stock_items: list[dict[str, Any]] = []
        for product in products:
            stock = int(normalize_number(product.get("stock", 0)))
            price = normalize_number(product.get("price", 0))
            discount = normalize_number(product.get("discountPercentage", 0))
            if stock <= threshold:
                low_stock_items.append(
                    {
                        "name": product.get("name", "Unknown Product"),
                        "team": product.get("team", "Unknown Team"),
                        "sport": product.get("sport", "Unknown Sport"),
                        "stock": stock,
                        "price": price,
                        "discountPercentage": discount,
                    }
                )
        low_stock_items.sort(key=lambda item: (item["stock"], item["name"]))
        return low_stock_items

    def build_report(self, payload: dict[str, Any]) -> dict[str, Any]:
        products, orders, threshold = self.validate_payload(payload)
        context = self.build_context(products, orders, threshold)
        return {
            "context": {
                "generatedAt": context.generated_at,
                "productCount": context.product_count,
                "orderCount": context.order_count,
                "lowStockThreshold": context.low_stock_threshold,
            },
            "orderStatusSummary": summarize_statuses(orders),
            "lowStockItems": self.build_low_stock_items(products, threshold),
        }


def run_inventory_report(payload: dict[str, Any], output_directory: Path) -> dict[str, Any]:
    service = InventoryReportService(output_directory=output_directory)
    report = service.build_report(payload)
    saved_path = service.save_report("inventory-report", report)
    return {
        "report": report,
        "savedPath": str(saved_path),
    }
