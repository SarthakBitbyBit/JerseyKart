from __future__ import annotations

import json
import sys

from commerce import CommerceServiceError, generate_recommendations


def load_payload() -> dict:
    raw_input = sys.stdin.read().strip()
    if not raw_input:
        raise CommerceServiceError("Recommendation generation requires a payload")
    return json.loads(raw_input)


def main() -> int:
    try:
        payload = load_payload()
        result = generate_recommendations(
            target=payload.get("targetProduct"),
            products=payload.get("products", []),
            limit=int(payload.get("limit", 4)),
        )
        sys.stdout.write(json.dumps({"success": True, **result}))
        return 0
    except CommerceServiceError as error:
        sys.stdout.write(json.dumps({"success": False, "message": str(error)}))
        return 1
    except json.JSONDecodeError as error:
        sys.stdout.write(json.dumps({"success": False, "message": f"Invalid JSON payload: {error.msg}"}))
        return 1
    except Exception as error:  # pragma: no cover
        sys.stdout.write(json.dumps({"success": False, "message": f"Unexpected Python error: {error}"}))
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
