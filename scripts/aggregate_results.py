import json
import statistics
from datetime import datetime
from pathlib import Path

ROOT = Path(".")
CONFIG_DIRS = {
    "A": ROOT / "jobs_baseline_a",
    "B": ROOT / "jobs_baseline_b",
    "Best": ROOT / "jobs_routed_best",
}

def parse_iso(ts):
    if not ts:
        return None
    return datetime.fromisoformat(ts.replace("Z", "+00:00"))

def aggregate():
    rows = []
    for cfg, base in CONFIG_DIRS.items():
        if not base.exists():
            continue
        for res_path in base.rglob("result.json"):
            data = json.loads(res_path.read_text(encoding="utf-8"))
            task = data.get("task_name")
            if not task:
                continue
            reward = (data.get("verifier_result") or {}).get("rewards", {}).get("reward")
            passed = 1 if (reward is not None and float(reward) > 0) else 0
            exc = data.get("exception_info") is not None
            ar = data.get("agent_result") or {}
            cost = float(ar.get("cost_usd") or 0.0)
            in_tok = int(ar.get("n_input_tokens") or 0)
            cache_tok = int(ar.get("n_cache_tokens") or 0)
            out_tok = int(ar.get("n_output_tokens") or 0)

            s_at = parse_iso(data.get("started_at"))
            f_at = parse_iso(data.get("finished_at"))
            wall_s = (f_at - s_at).total_seconds() if (s_at and f_at) else 0.0

            ae = data.get("agent_execution") or {}
            ae_s = parse_iso(ae.get("started_at"))
            ae_f = parse_iso(ae.get("finished_at"))
            exec_s = (ae_f - ae_s).total_seconds() if (ae_s and ae_f) else 0.0

            switches = 0
            for dfile in res_path.parent.rglob("decisions.jsonl"):
                for line in dfile.read_text(encoding="utf-8").splitlines():
                    if not line.strip():
                        continue
                    rec = json.loads(line)
                    if rec.get("switched") or rec.get("action") == "switch":
                        switches += 1

            rows.append({
                "config": cfg,
                "task": task,
                "trial": res_path.parent.name,
                "reward": float(reward) if reward is not None else 0.0,
                "passed": passed,
                "exc": exc,
                "cost_usd": cost,
                "in_tok": in_tok,
                "cache_tok": cache_tok,
                "out_tok": out_tok,
                "wall_s": round(wall_s, 2),
                "exec_s": round(exec_s, 2),
                "switches": switches,
            })

    summary = {}
    for cfg in ["A", "B", "Best"]:
        c_rows = [r for r in rows if r["config"] == cfg]
        n = len(c_rows)
        passes = sum(r["passed"] for r in c_rows)
        total_cost = sum(r["cost_usd"] for r in c_rows)
        in_tok = sum(r["in_tok"] for r in c_rows)
        cache_tok = sum(r["cache_tok"] for r in c_rows)
        out_tok = sum(r["out_tok"] for r in c_rows)
        cache_ratio = (cache_tok / in_tok) if in_tok > 0 else 0.0
        cached_cost = total_cost * cache_ratio
        uncached_cost = total_cost - cached_cost
        exec_list = [r["exec_s"] for r in c_rows if r["exec_s"] > 0]
        wall_list = [r["wall_s"] for r in c_rows if r["wall_s"] > 0]
        switches = sum(r["switches"] for r in c_rows)

        summary[cfg] = {
            "trials": n,
            "passes": passes,
            "pass_rate_pct": round((passes / n * 100.0) if n else 0.0, 2),
            "total_cost_usd": round(total_cost, 6),
            "cached_cost_usd": round(cached_cost, 6),
            "uncached_cost_usd": round(uncached_cost, 6),
            "cost_per_pass_usd": f"${total_cost / passes:.6f}" if passes > 0 else "N/A (0 passes)",
            "cached_cost_per_pass_usd": f"${cached_cost / passes:.6f}" if passes > 0 else "N/A (0 passes)",
            "uncached_cost_per_pass_usd": f"${uncached_cost / passes:.6f}" if passes > 0 else "N/A (0 passes)",
            "in_tok": in_tok,
            "cache_tok": cache_tok,
            "out_tok": out_tok,
            "cache_hit_rate_pct": round(cache_ratio * 100.0, 2),
            "median_exec_s": round(statistics.median(exec_list), 2) if exec_list else 0.0,
            "mean_exec_s": round(statistics.mean(exec_list), 2) if exec_list else 0.0,
            "total_wall_s": round(sum(wall_list), 2),
            "mean_wall_s": round(statistics.mean(wall_list), 2) if wall_list else 0.0,
            "switches": switches,
        }

    out = {"summary": summary, "trials": rows}
    Path("traces").mkdir(exist_ok=True)
    Path("traces/aggregated_metrics.json").write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))

if __name__ == "__main__":
    aggregate()
