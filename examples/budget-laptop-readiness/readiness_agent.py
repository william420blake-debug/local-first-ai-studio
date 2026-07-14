"""Generate a bounded local-AI readiness report with Ollama.

The script sends one synthetic, user-approved input file to a locally running
Ollama server. It does not browse, upload files, read unrelated folders, or
take actions on the computer.
"""

from __future__ import annotations

import argparse
import json
import time
import urllib.request
from datetime import datetime, timezone
from pathlib import Path


SYSTEM_PROMPT = """You create short factual local-AI readiness reports as JSON.
Use only the facts inside INPUT. Never invent benchmarks, hardware, results, or credentials.
Choose one decision: GO_SMALL, NEEDS_UPGRADE, or NOT_A_FIT.
Keep every field to one or two short sentences and the complete response under 130 words.
Do not describe software buttons, interfaces, or steps that are not in INPUT.
Prefer a small, reversible workflow. Say 'unknown' when a required fact is missing.
"""

REPORT_SCHEMA = {
    "type": "object",
    "properties": {
        "decision": {
            "type": "string",
            "enum": ["GO_SMALL", "NEEDS_UPGRADE", "NOT_A_FIT"],
        },
        "why": {"type": "string"},
        "limitations": {"type": "string"},
    },
    "required": [
        "decision",
        "why",
        "limitations",
    ],
    "additionalProperties": False,
}


def post_json(url: str, payload: dict) -> dict:
    body = json.dumps(payload).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=body,
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=300) as response:
        return json.load(response)


def per_second(count: int | None, duration_ns: int | None) -> float:
    if not count or not duration_ns:
        return 0.0
    return round(count / (duration_ns / 1_000_000_000), 2)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="sample-request.json")
    parser.add_argument("--output", default="sample-output.md")
    parser.add_argument("--metrics", default="run-metrics.json")
    parser.add_argument("--model", default="qwen3.5:0.8b")
    parser.add_argument("--endpoint", default="http://127.0.0.1:11434/api/generate")
    args = parser.parse_args()

    input_path = Path(args.input).resolve()
    output_path = Path(args.output).resolve()
    metrics_path = Path(args.metrics).resolve()
    source = json.loads(input_path.read_text(encoding="utf-8"))

    payload = {
        "model": args.model,
        "system": SYSTEM_PROMPT,
        "prompt": "INPUT\n" + json.dumps(source, indent=2),
        "stream": False,
        "think": False,
        "format": REPORT_SCHEMA,
        "options": {
            "num_ctx": 4096,
            "num_predict": 260,
            "temperature": 0,
        },
    }

    started = time.perf_counter()
    result = post_json(args.endpoint, payload)
    wall_seconds = round(time.perf_counter() - started, 2)
    structured = json.loads(result.get("response", "{}"))
    missing = [key for key in REPORT_SCHEMA["required"] if not structured.get(key)]
    if missing:
        raise RuntimeError("Model omitted required fields: " + ", ".join(missing))
    report = (
        f"# Decision\n{structured['decision']}\n\n"
        f"# Why\n{structured['why']}\n\n"
        "# Recommended first workflow\n"
        f"{source['requested_workflow']} Success test: {source['success_test']}\n\n"
        "# Safety boundary\n"
        f"Allowed: {source['allowed_access']} Forbidden: {source['forbidden_access']}\n\n"
        f"# Limitations\n{structured['limitations']}"
    )

    output_path.write_text(report + "\n", encoding="utf-8")
    metrics = {
        "recorded_at_utc": datetime.now(timezone.utc).isoformat(),
        "model": args.model,
        "context_tokens": 4096,
        "wall_seconds": wall_seconds,
        "ollama_total_seconds": round(result.get("total_duration", 0) / 1_000_000_000, 2),
        "load_seconds": round(result.get("load_duration", 0) / 1_000_000_000, 2),
        "prompt_tokens": result.get("prompt_eval_count", 0),
        "prompt_tokens_per_second": per_second(
            result.get("prompt_eval_count"), result.get("prompt_eval_duration")
        ),
        "output_tokens": result.get("eval_count", 0),
        "output_tokens_per_second": per_second(
            result.get("eval_count"), result.get("eval_duration")
        ),
        "done": bool(result.get("done")),
    }
    metrics_path.write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metrics, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
