"""Write the numbers the website shows, straight from the pipeline's saved results:

    python tools/make_site_data.py

Run it again after `couponroi all`. It writes site/data.json and site/households.json.
"""

import json
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "artifacts" / "app"
SITE = ROOT / "site"


def load(name):
    return json.loads((APP / f"{name}.json").read_text(encoding="utf-8"))


def interval(r):
    return {k: round(r[k], 2) for k in ("est", "lo", "hi")}


def main():
    causal, policy, eda, churn, uplift, meta = map(load, ("causal", "policy", "eda", "churn", "uplift", "uplift_meta"))
    pooled, roi = causal["pooled"], causal["roi"]
    model = next(m for m in churn["summary"] if m["model"] == "LightGBM")
    unseen = next(r for r in uplift["out_of_time"] if r["learner"] == uplift["chosen_learner"])
    before = eda["targeting_bias"]["pre_spend"]
    letters = next(r for r in eda["redemption"]["by_type"] if r["campaign_type"] == "Type A")

    data = {
        "gap": {
            "all": interval(pooled["naive_post"]),
            "alike": interval(pooled["did_matched"]),
            "pairs": pooled["n_pairs"],
            "waves": [
                {"wave": w["wave"], "all": round(w["naive_post"]["est"], 2), **interval(w["did_matched"])}
                for w in causal["waves"]
            ],
        },
        "before": [
            {"wave": i + 1, "recipients": w["recipients"], "others": w["non-recipients"]} for i, w in enumerate(before)
        ],
        "weeks": [{"week": e["rel_week"], **interval(e)} for e in causal["event_study"]],
        "used": round(letters["household_redemption_rate"], 4),
        "choices": [{"name": r["spec"], **interval(r)} for r in causal["robustness"]],
        "even": {
            "est": round(roi["simulated_profit_per_booklet"], 2),
            "lo": round(roi["simulated_profit_lo"], 2),
            "hi": round(roi["simulated_profit_hi"], 2),
            "needed": round(roi["breakeven_lift_per_week"], 2),
            "margin": roi["assumptions"]["gross_margin"],
            "cost": roi["assumptions"]["cost_per_booklet"],
        },
        "few": round(eda["revenue_concentration"]["top20_share"], 3),
        "quiet": {"found": round(model["recall_at_k"], 6), "auc": round(model["roc_auc"], 2)},
        "who": {
            "all": round(policy["holdout_profit_per_1000_all"]["uplift model"] / 1000, 2),
            "top": round(policy["holdout_profit_per_1000_at_30pct"]["uplift model"] / 300, 2),
            "gain": [round(unseen["top30_gain_lo"], 2), round(unseen["top30_gain_hi"], 2)],
        },
        "test": round(causal["power"]["n_per_arm_cuped"]),
        "model": {
            "average": meta["ate"],
            "center": meta["center"],
            "trust": round(meta["shrinkage"], 2),
            "weeks": pooled["post_weeks_avg"],
        },
    }
    (SITE / "data.json").write_text(json.dumps(data, indent=1) + "\n", encoding="utf-8", newline="\n")

    with duckdb.connect(str(APP / "app.duckdb"), read_only=True) as db:
        rows = db.sql(
            "SELECT round(uplift_raw, 3), round(coalesce(lapse_prob, -1), 4), round(spend_16w, 2) "
            "FROM household_scores ORDER BY household_id"
        ).fetchall()
    uplift_raw, risk, spend = (list(column) for column in zip(*rows, strict=True))
    households = {"uplift": uplift_raw, "risk": risk, "spend": spend}
    (SITE / "households.json").write_text(json.dumps(households, separators=(",", ":")), encoding="utf-8")
    print(f"{len(rows):,} households, {(SITE / 'households.json').stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
