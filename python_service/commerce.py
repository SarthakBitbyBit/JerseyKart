from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import Any


class CommerceServiceError(Exception):
    """Base exception for Python commerce services."""


class InvoiceGenerationError(CommerceServiceError):
    """Raised when invoice input or persistence fails."""


class RecommendationError(CommerceServiceError):
    """Raised when recommendation input is invalid."""


def ensure_directory(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def parse_number(value: Any) -> float:
    if isinstance(value, (int, float)):
        return float(value)
    try:
        return float(value)
    except (TypeError, ValueError) as error:
        raise CommerceServiceError(f"Invalid numeric value: {value!r}") from error


def parse_datetime(value: Any) -> datetime:
    text = str(value or "").replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(text)
    except ValueError as error:
        raise CommerceServiceError(f"Invalid datetime value: {value!r}") from error
    return parsed.astimezone(UTC)


def status_counts(orders: list[dict[str, Any]]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for order in orders:
        key = str(order.get("status", "UNKNOWN")).upper()
        counts[key] = counts.get(key, 0) + 1
    return counts


@dataclass
class InvoiceLine:
    name: str
    size: str
    quantity: int
    unit_price: float

    @property
    def total(self) -> float:
        return self.quantity * self.unit_price


class BaseFileService:
    def __init__(self, output_directory: Path) -> None:
        self.output_directory = ensure_directory(output_directory)

    def save_json(self, filename_prefix: str, payload: dict[str, Any]) -> Path:
        timestamp = datetime.now(UTC).strftime("%Y%m%d-%H%M%S")
        filepath = self.output_directory / f"{filename_prefix}-{timestamp}.json"
        try:
            filepath.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        except OSError as error:
            raise CommerceServiceError(f"Could not save JSON file at {filepath}") from error
        return filepath


class InvoiceService(BaseFileService):
    def validate_order(self, order: dict[str, Any]) -> None:
        if not order:
            raise InvoiceGenerationError("Order payload is required")
        if not isinstance(order.get("items"), list) or not order["items"]:
            raise InvoiceGenerationError("Order must include at least one item")
        if not order.get("customer"):
            raise InvoiceGenerationError("Order must include customer details")
        if not order.get("shippingAddress"):
            raise InvoiceGenerationError("Order must include shipping address")

    def build_lines(self, items: list[dict[str, Any]]) -> list[InvoiceLine]:
        lines: list[InvoiceLine] = []
        for item in items:
            lines.append(
                InvoiceLine(
                    name=str(item.get("name", "Unknown Jersey")),
                    size=str(item.get("size", "NA")),
                    quantity=int(parse_number(item.get("quantity", 0))),
                    unit_price=parse_number(item.get("unitPrice", 0)),
                )
            )
        return lines

    def build_invoice(self, order: dict[str, Any]) -> dict[str, Any]:
        self.validate_order(order)
        lines = self.build_lines(order["items"])
        pricing = order.get("pricing", {})
        created_at = parse_datetime(order.get("createdAt", datetime.now(UTC).isoformat()))
        return {
            "invoiceNumber": f"INV-{str(order.get('_id') or order.get('id') or 'UNKNOWN')[-8:].upper()}",
            "issuedAt": created_at.isoformat(),
            "customer": {
                "name": order["customer"].get("name", ""),
                "email": order["customer"].get("email", ""),
                "phone": order["customer"].get("phone", ""),
            },
            "shippingAddress": order["shippingAddress"],
            "lineItems": [
                {
                    "name": line.name,
                    "size": line.size,
                    "quantity": line.quantity,
                    "unitPrice": line.unit_price,
                    "lineTotal": line.total,
                }
                for line in lines
            ],
            "summary": {
                "subtotal": parse_number(pricing.get("subtotal", sum(line.total for line in lines))),
                "shippingFee": parse_number(pricing.get("shippingFee", 0)),
                "total": parse_number(pricing.get("total", sum(line.total for line in lines))),
                "currency": pricing.get("currency", "INR"),
            },
            "payment": order.get("payment", {}),
            "status": order.get("status", "PLACED"),
        }

    def generate(self, order: dict[str, Any]) -> dict[str, Any]:
        invoice = self.build_invoice(order)
        saved_path = self.save_json("invoice", invoice)
        return {"invoice": invoice, "savedPath": str(saved_path)}


class BaseRecommender:
    def score_product(self, target: dict[str, Any], candidate: dict[str, Any]) -> float:
        raise NotImplementedError


class JerseyRecommender(BaseRecommender):
    def score_product(self, target: dict[str, Any], candidate: dict[str, Any]) -> float:
        if str(target.get("_id")) == str(candidate.get("_id")):
            return float("-inf")

        score = 0.0
        if target.get("sport") == candidate.get("sport"):
            score += 4
        if target.get("team") == candidate.get("team"):
            score += 5
        if target.get("league") == candidate.get("league"):
            score += 2
        if bool(candidate.get("featured")):
            score += 1.5

        target_price = parse_number(target.get("price", 0))
        candidate_price = parse_number(candidate.get("price", 0))
        score -= abs(target_price - candidate_price) / 1000

        if set(target.get("sizes", [])) & set(candidate.get("sizes", [])):
            score += 1

        return score

    def recommend(self, target: dict[str, Any], products: list[dict[str, Any]], limit: int = 4) -> list[dict[str, Any]]:
        if not target:
            raise RecommendationError("Target product is required")
        if not isinstance(products, list):
            raise RecommendationError("Products payload must be a list")

        ranked = sorted(products, key=lambda candidate: self.score_product(target, candidate), reverse=True)
        result = []
        for candidate in ranked:
            if len(result) >= limit:
                break
            if str(candidate.get("_id")) == str(target.get("_id")):
                continue
            result.append(
                {
                    "id": str(candidate.get("_id") or candidate.get("id") or ""),
                    "name": candidate.get("name", ""),
                    "sport": candidate.get("sport", ""),
                    "team": candidate.get("team", ""),
                    "league": candidate.get("league", ""),
                    "price": parse_number(candidate.get("price", 0)),
                    "discountPercentage": parse_number(candidate.get("discountPercentage", 0)),
                    "imageUrl": candidate.get("imageUrl", ""),
                    "featured": bool(candidate.get("featured", False)),
                }
            )
        return result


def generate_invoice_for_order(order: dict[str, Any], output_directory: Path) -> dict[str, Any]:
    service = InvoiceService(output_directory=output_directory)
    return service.generate(order)


def generate_recommendations(target: dict[str, Any], products: list[dict[str, Any]], limit: int = 4) -> dict[str, Any]:
    recommender = JerseyRecommender()
    return {
        "targetProductId": str(target.get("_id") or target.get("id") or ""),
        "recommendations": recommender.recommend(target=target, products=products, limit=limit),
        "metadata": {
            "generatedAt": datetime.now(UTC).isoformat(),
            "totalProductsEvaluated": len(products),
            "statusBreakdown": status_counts([]),
        },
    }
