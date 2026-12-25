#!/usr/bin/env python3
"""
balance_check.py — Deterministic Game Ecosystem Balance & Anti-Exploit Validator.
Stdlib-only helper for `game-audit` and `game-review`.

Checks:
1. Crafting Anti-Arbitrage (sell_price vs purchasable ingredient cost).
2. Economy Faucet-to-Sink Ratio per game phase (inflation vs starvation detection).
3. Leveling XP & Time-to-Level (TTL) curve spikes (grind-wall detection).
4. Combat Time-to-Kill (TTK) bounds (one-shot vs bullet-sponge detection).
5. Gear/Skill Power Budget outliers (degenerate dominant strategy vs dead item).

Input JSON schema (all top-level sections optional; checks run on present sections):
{
  "items": {
    "item_mat_iron": {"buy_price": 10, "sell_price": 4},
    "item_wpn_iron_sword": {"buy_price": null, "sell_price": 25}
  },
  "recipes": [
    {
      "id": "rcp_iron_sword",
      "output_item": "item_wpn_iron_sword",
      "output_qty": 1,
      "craft_fee": 2,
      "cooldown_sec": 0,
      "ingredients": {"item_mat_iron": 2}
    }
  ],
  "economy_phases": [
    {"phase": "early", "faucet_per_hour": 500, "sink_per_hour": 280},
    {"phase": "mid",   "faucet_per_hour": 2000, "sink_per_hour": 1650}
  ],
  "levels": [
    {"level": 1, "xp_required": 100, "xp_per_hour": 300},
    {"level": 2, "xp_required": 180, "xp_per_hour": 360}
  ],
  "encounters": [
    {
      "id": "mob_goblin",
      "tier": "common",
      "enemy_hp": 120,
      "enemy_armor": 20,
      "enemy_dps": 15,
      "player_raw_dps": 30,
      "player_hp": 200,
      "player_armor": 25
    }
  ],
  "gear_options": [
    {"id": "wpn_sword", "tier": 1, "effective_dps": 25, "safety_factor": 1.0, "cost_weight": 1.0},
    {"id": "wpn_bow",   "tier": 1, "effective_dps": 20, "safety_factor": 1.3, "cost_weight": 1.05}
  ]
}
"""

from __future__ import annotations

import argparse
import json
import math
import sys
from pathlib import Path
from typing import Any

TTK_BOUNDS: dict[str, tuple[float, float]] = {
    "common": (3.0, 10.0),
    "elite": (15.0, 45.0),
    "boss": (90.0, 240.0),
}

PHASE_SINK_RATIO_BOUNDS: dict[str, tuple[float, float]] = {
    "early": (0.40, 0.75),
    "mid": (0.75, 0.95),
    "endgame": (0.75, 0.98),
}


def hyperbolic_mitigation(raw_dps: float, armor: float, k: float = 100.0) -> float:
    """Standard non-negative armor mitigation: raw_dps * (k / (k + max(0, armor)))."""
    if raw_dps <= 0:
        return 0.0
    eff_armor = max(0.0, armor)
    return raw_dps * (k / (k + eff_armor))


def check_crafting_arbitrage(data: dict[str, Any]) -> list[dict[str, Any]]:
    items: dict[str, dict[str, Any]] = data.get("items", {})
    recipes: list[dict[str, Any]] = data.get("recipes", [])
    findings: list[dict[str, Any]] = []

    for rcp in recipes:
        rcp_id = rcp.get("id", "<unnamed_recipe>")
        out_id = rcp.get("output_item", "")
        out_qty = float(rcp.get("output_qty", 1))
        fee = float(rcp.get("craft_fee", 0))
        cooldown = float(rcp.get("cooldown_sec", 0))
        ingredients: dict[str, float] = rcp.get("ingredients", {})

        if out_id not in items:
            findings.append({
                "severity": "MAJOR",
                "category": "CRAFTING_MISSING_ITEM",
                "target": rcp_id,
                "message": f"Output item '{out_id}' tidak terdaftar di tabel items.",
            })
            continue

        sell_total = float(items[out_id].get("sell_price") or 0) * out_qty
        all_purchasable = True
        buy_cost = fee

        for ing_id, qty in ingredients.items():
            if qty <= 0:
                findings.append({
                    "severity": "BLOCKER",
                    "category": "INVALID_INGREDIENT_QTY",
                    "target": rcp_id,
                    "message": f"Ingredient '{ing_id}' memiliki qty <= 0 ({qty}).",
                })
                all_purchasable = False
                break
            ing = items.get(ing_id)
            if not ing:
                findings.append({
                    "severity": "MAJOR",
                    "category": "CRAFTING_MISSING_ITEM",
                    "target": rcp_id,
                    "message": f"Ingredient '{ing_id}' tidak terdaftar di tabel items.",
                })
                all_purchasable = False
                break
            buy_price = ing.get("buy_price")
            if buy_price is None or float(buy_price) <= 0:
                all_purchasable = False
            else:
                buy_cost += float(buy_price) * float(qty)

        if all_purchasable and ingredients and sell_total > buy_cost and cooldown <= 0:
            profit = round(sell_total - buy_cost, 4)
            findings.append({
                "severity": "BLOCKER",
                "category": "CRAFTING_ARBITRAGE",
                "target": rcp_id,
                "message": (
                    f"Infinite money exploit: modal beli NPC ({buy_cost}) < harga jual hasil "
                    f"({sell_total}), profit bersih +{profit} tanpa cooldown/material langka."
                ),
            })

    return findings


def check_economy_phases(data: dict[str, Any]) -> list[dict[str, Any]]:
    phases: list[dict[str, Any]] = data.get("economy_phases", [])
    findings: list[dict[str, Any]] = []

    for entry in phases:
        phase = str(entry.get("phase", "mid")).lower()
        faucet = float(entry.get("faucet_per_hour", 0))
        sink = float(entry.get("sink_per_hour", 0))

        if faucet <= 0:
            findings.append({
                "severity": "MAJOR",
                "category": "ECONOMY_ZERO_FAUCET",
                "target": f"phase:{phase}",
                "message": f"Faucet per jam <= 0 ({faucet}); pemain tidak memiliki pemasukan.",
            })
            continue

        ratio = sink / faucet
        low, high = PHASE_SINK_RATIO_BOUNDS.get(phase, (0.70, 0.95))
        if ratio < low:
            findings.append({
                "severity": "MAJOR",
                "category": "ECONOMY_INFLATION_RISK",
                "target": f"phase:{phase}",
                "message": (
                    f"Sink/Faucet ratio terlalu rendah ({ratio:.2f} < {low:.2f}). "
                    "Uang akan menumpuk cepat dan memicu hiper-inflasi harga/hilangnya nilai mata uang."
                ),
            })
        elif ratio > 1.0:
            findings.append({
                "severity": "BLOCKER",
                "category": "ECONOMY_BANKRUPTCY_DRAIN",
                "target": f"phase:{phase}",
                "message": (
                    f"Sink/Faucet ratio > 1.00 ({ratio:.2f}). Rata-rata pemain tekor setiap jam "
                    "dan berisiko terkena Economic Softlock (bangkrut total)."
                ),
            })
        elif ratio > high:
            findings.append({
                "severity": "MINOR",
                "category": "ECONOMY_TIGHT_SINK",
                "target": f"phase:{phase}",
                "message": f"Sink/Faucet ratio sangat ketat ({ratio:.2f} > {high:.2f}); terasa terlalu grindy.",
            })

    return findings


def check_leveling_curve(data: dict[str, Any]) -> list[dict[str, Any]]:
    levels: list[dict[str, Any]] = sorted(
        data.get("levels", []), key=lambda x: int(x.get("level", 0))
    )
    findings: list[dict[str, Any]] = []
    prev_ttl_min: float | None = None

    for row in levels:
        lvl = int(row.get("level", 0))
        xp_req = float(row.get("xp_required", 0))
        xp_hr = float(row.get("xp_per_hour", 0))

        if xp_req <= 0 or xp_hr <= 0:
            findings.append({
                "severity": "BLOCKER",
                "category": "INVALID_XP_CURVE",
                "target": f"level:{lvl}",
                "message": f"xp_required ({xp_req}) dan xp_per_hour ({xp_hr}) wajib > 0.",
            })
            continue

        ttl_min = (xp_req / xp_hr) * 60.0
        if prev_ttl_min is not None and prev_ttl_min > 0:
            jump_ratio = ttl_min / prev_ttl_min
            if jump_ratio > 1.75:
                findings.append({
                    "severity": "MAJOR",
                    "category": "LEVELING_GRIND_SPIKE",
                    "target": f"level:{lvl}",
                    "message": (
                        f"Lonjakan Time-to-Level tajam di Level {lvl}: {prev_ttl_min:.1f} mnt -> "
                        f"{ttl_min:.1f} mnt ({jump_ratio:.2f}x lipat; batas mulus <= 1.75x)."
                    ),
                })
        prev_ttl_min = ttl_min

    return findings


def check_combat_encounters(data: dict[str, Any]) -> list[dict[str, Any]]:
    encounters: list[dict[str, Any]] = data.get("encounters", [])
    findings: list[dict[str, Any]] = []

    for enc in encounters:
        enc_id = enc.get("id", "<unnamed_encounter>")
        tier = str(enc.get("tier", "common")).lower()
        enemy_hp = float(enc.get("enemy_hp", 0))
        enemy_armor = float(enc.get("enemy_armor", 0))
        enemy_dps = float(enc.get("enemy_dps", 0))
        player_raw_dps = float(enc.get("player_raw_dps", 0))
        player_hp = float(enc.get("player_hp", 1))
        player_armor = float(enc.get("player_armor", 0))

        eff_player_dps = hyperbolic_mitigation(player_raw_dps, enemy_armor)
        if eff_player_dps <= 0 or enemy_hp <= 0:
            findings.append({
                "severity": "BLOCKER",
                "category": "COMBAT_INVALID_DPS_OR_HP",
                "target": enc_id,
                "message": f"Effective player DPS ({eff_player_dps}) atau Enemy HP ({enemy_hp}) <= 0.",
            })
            continue

        ttk = enemy_hp / eff_player_dps
        low, high = TTK_BOUNDS.get(tier, (3.0, 15.0))
        if ttk < low:
            findings.append({
                "severity": "MINOR",
                "category": "COMBAT_TTK_TOO_FAST",
                "target": enc_id,
                "message": f"TTK '{enc_id}' ({tier}) hanya {ttk:.1f}s (< {low:.1f}s); musuh mati instan tanpa taktik.",
            })
        elif ttk > high:
            findings.append({
                "severity": "MAJOR",
                "category": "COMBAT_BULLET_SPONGE",
                "target": enc_id,
                "message": f"TTK '{enc_id}' ({tier}) mencapai {ttk:.1f}s (> {high:.1f}s); terasa bullet-sponge & membosankan.",
            })

        eff_enemy_dps = hyperbolic_mitigation(enemy_dps, player_armor)
        if eff_enemy_dps > 0:
            player_survival_sec = player_hp / eff_enemy_dps
            if player_survival_sec < 2.0:
                findings.append({
                    "severity": "MAJOR",
                    "category": "COMBAT_UNFAIR_ONESHOT",
                    "target": enc_id,
                    "message": (
                        f"Survivability pemain melawan '{enc_id}' hanya {player_survival_sec:.2f}s (< 2.0s); "
                        "risiko unfair one-shot tinggi."
                    ),
                })

    return findings


def check_power_budget(data: dict[str, Any]) -> list[dict[str, Any]]:
    options: list[dict[str, Any]] = data.get("gear_options", [])
    findings: list[dict[str, Any]] = []
    by_tier: dict[Any, list[tuple[str, float]]] = {}

    for opt in options:
        opt_id = str(opt.get("id", "<unnamed_gear>"))
        tier = opt.get("tier", 1)
        dps = float(opt.get("effective_dps", 0))
        safety = float(opt.get("safety_factor", 1.0))
        cost = float(opt.get("cost_weight", 1.0))
        if cost <= 0:
            findings.append({
                "severity": "BLOCKER",
                "category": "INVALID_COST_WEIGHT",
                "target": opt_id,
                "message": f"cost_weight pada '{opt_id}' wajib > 0.",
            })
            continue
        utility = (dps * safety) / cost
        by_tier.setdefault(tier, []).append((opt_id, utility))

    for tier, items in by_tier.items():
        if len(items) < 2:
            continue
        mean_util = sum(u for _, u in items) / len(items)
        if mean_util <= 0:
            continue
        for opt_id, util in items:
            deviation = (util - mean_util) / mean_util
            if deviation > 0.35:
                findings.append({
                    "severity": "MAJOR",
                    "category": "DOMINANT_STRATEGY_OUTLIER",
                    "target": opt_id,
                    "message": (
                        f"Power budget '{opt_id}' (tier {tier}) +{deviation * 100:.1f}% di atas rata-rata tier "
                        f"({util:.2f} vs {mean_util:.2f}); berpotensi mematikan variasi build lain."
                    ),
                })
            elif deviation < -0.35:
                findings.append({
                    "severity": "MINOR",
                    "category": "UNDERPOWERED_DEAD_OPTION",
                    "target": opt_id,
                    "message": (
                        f"Power budget '{opt_id}' (tier {tier}) {deviation * 100:.1f}% di bawah rata-rata tier "
                        f"({util:.2f} vs {mean_util:.2f}); berisiko menjadi dead item."
                    ),
                })

    return findings


def evaluate_ecosystem(data: dict[str, Any]) -> dict[str, Any]:
    findings = (
        check_crafting_arbitrage(data)
        + check_economy_phases(data)
        + check_leveling_curve(data)
        + check_combat_encounters(data)
        + check_power_budget(data)
    )
    counts = {"BLOCKER": 0, "MAJOR": 0, "MINOR": 0}
    for f in findings:
        sev = f["severity"]
        counts[sev] = counts.get(sev, 0) + 1

    if counts["BLOCKER"] > 0:
        status = "NON-COMPLIANT"
    elif counts["MAJOR"] > 0:
        status = "WARNINGS_MAJOR"
    else:
        status = "BALANCED"

    return {"status": status, "counts": counts, "findings": findings}


def run_self_test() -> None:
    healthy_sample = {
        "items": {
            "item_mat_iron": {"buy_price": 15, "sell_price": 5},
            "item_wpn_sword": {"buy_price": None, "sell_price": 28},
        },
        "recipes": [
            {
                "id": "rcp_sword",
                "output_item": "item_wpn_sword",
                "output_qty": 1,
                "craft_fee": 5,
                "cooldown_sec": 0,
                "ingredients": {"item_mat_iron": 2},
            }
        ],
        "economy_phases": [
            {"phase": "early", "faucet_per_hour": 500, "sink_per_hour": 280},
            {"phase": "mid", "faucet_per_hour": 2000, "sink_per_hour": 1700},
        ],
        "levels": [
            {"level": 1, "xp_required": 100, "xp_per_hour": 300},
            {"level": 2, "xp_required": 150, "xp_per_hour": 330},
        ],
        "encounters": [
            {
                "id": "mob_wolf",
                "tier": "common",
                "enemy_hp": 140,
                "enemy_armor": 20,
                "enemy_dps": 18,
                "player_raw_dps": 30,
                "player_hp": 220,
                "player_armor": 25,
            }
        ],
        "gear_options": [
            {"id": "wpn_sword", "tier": 1, "effective_dps": 25, "safety_factor": 1.0, "cost_weight": 1.0},
            {"id": "wpn_spear", "tier": 1, "effective_dps": 23, "safety_factor": 1.1, "cost_weight": 1.0},
        ],
    }
    res_ok = evaluate_ecosystem(healthy_sample)
    assert res_ok["status"] == "BALANCED" and res_ok["counts"]["BLOCKER"] == 0, f"Unexpected failure: {res_ok}"

    broken_sample = {
        "items": {
            "item_herb": {"buy_price": 5, "sell_price": 2},
            "item_potion": {"buy_price": None, "sell_price": 20},
        },
        "recipes": [
            {
                "id": "rcp_exploit_potion",
                "output_item": "item_potion",
                "output_qty": 1,
                "craft_fee": 0,
                "cooldown_sec": 0,
                "ingredients": {"item_herb": 2},
            }
        ],
        "economy_phases": [{"phase": "mid", "faucet_per_hour": 1000, "sink_per_hour": 1200}],
        "levels": [
            {"level": 1, "xp_required": 100, "xp_per_hour": 400},
            {"level": 2, "xp_required": 1000, "xp_per_hour": 400},
        ],
        "encounters": [
            {
                "id": "mob_sponge",
                "tier": "common",
                "enemy_hp": 5000,
                "enemy_armor": 100,
                "enemy_dps": 500,
                "player_raw_dps": 20,
                "player_hp": 100,
                "player_armor": 0,
            }
        ],
        "gear_options": [
            {"id": "wpn_god_blade", "tier": 1, "effective_dps": 100, "safety_factor": 1.5, "cost_weight": 1.0},
            {"id": "wpn_rusty_dagger", "tier": 1, "effective_dps": 15, "safety_factor": 1.0, "cost_weight": 1.0},
        ],
    }
    res_bad = evaluate_ecosystem(broken_sample)
    cats = {f["category"] for f in res_bad["findings"]}
    assert res_bad["status"] == "NON-COMPLIANT"
    for expected in (
        "CRAFTING_ARBITRAGE",
        "ECONOMY_BANKRUPTCY_DRAIN",
        "LEVELING_GRIND_SPIKE",
        "COMBAT_BULLET_SPONGE",
        "COMBAT_UNFAIR_ONESHOT",
        "DOMINANT_STRATEGY_OUTLIER",
    ):
        assert expected in cats, f"Missing expected detection: {expected}"

    assert math.isfinite(hyperbolic_mitigation(50, 999999)) and hyperbolic_mitigation(50, 999999) > 0
    print("SELF-TEST: PASS (Crafting arbitrage, Faucet-Sink, XP/TTL spike, Combat TTK/Oneshot, & Power Budget verified)")


def main() -> int:
    parser = argparse.ArgumentParser(description="Game Ecosystem Balance & Anti-Arbitrage Validator")
    parser.add_argument("--input", type=Path, help="Path ke file JSON parameter balance game")
    parser.add_argument("--self-test", action="store_true", help="Jalankan unit self-test deterministik")
    args = parser.parse_args()

    if args.self_test:
        run_self_test()
        return 0

    if not args.input:
        parser.error("Wajib menyertakan --input <file.json> atau --self-test")

    raw = json.loads(args.input.read_text(encoding="utf-8"))
    result = evaluate_ecosystem(raw)
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0 if result["counts"]["BLOCKER"] == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
