from __future__ import annotations

import json
import sys
from pathlib import Path

from reporting import ReportingError, run_inventory_report


def load_payload() -> dict:
    raw_input = sys.stdin.read().strip()
    if not raw_input:
        return {"products": [], "orders": [], "lowStockThreshold": 10}
    return json.loads(raw_input)


def main() -> int:
    try:
        payload = load_payload()
        output_directory = Path(__file__).resolve().parent.parent / "reports"
        result = run_inventory_report(payload=payload, output_directory=output_directory)
        sys.stdout.write(json.dumps({"success": True, **result}))
        return 0
    except ReportingError as error:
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
