#!/usr/bin/env python3
"""tests/fixtures/genrank_mock.json — tests/verify.py 모의 GenRank 서버용 실측 응답 축약본
원본: 2026-12-23 GenRank API v2 실응답(측정주 2026-12-20 / 전주 2026-12-13)을
monetization/_work_citation/ 에 받아 둔 것. response_text·citations 는 축약/제거.
"""
import json, os

SRC = "/workspace/monetization/_work_citation"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fixtures", "genrank_mock.json")
SLUGS = ["home-air-best-humidity", "air-purifiers-offer-value-money-ko", "home-vacuums-best-general"]


def trim_results(d):
    out = {
        "meta": d.get("meta", {}), "question": d.get("question", {}),
        "week_start": d.get("week_start"), "methodology_version": d.get("methodology_version"),
        "models": d.get("models", []), "cells_4w": d.get("cells_4w", {}), "entities": d.get("entities", []),
        "responses": [],
    }
    for r in d.get("responses", []):
        out["responses"].append({
            "model_id": r.get("model_id"), "measured_at": r.get("measured_at"), "week_start": r.get("week_start"),
            "route": r.get("route"), "search_location": r.get("search_location"), "status": r.get("status"),
            "response_text": (r.get("response_text") or "")[:120],
            "entities": r.get("entities", []), "citations": [],
        })
    return out


def main():
    fx = {"questions": {}, "categories": {}, "entity_search": {}, "entity_overview": {}}
    for s in SLUGS:
        cur = json.load(open(f"{SRC}/v9_{s}.json" if os.path.exists(f"{SRC}/v9_{s}.json") else f"{SRC}/v9c_{s}.json"))
        prev = json.load(open(f"{SRC}/v9prev_{s}.json"))
        fx["questions"][s] = {cur["week_start"]: trim_results(cur), prev["week_start"]: trim_results(prev)}
    for k in ["products-home-air", "products-home-vacuums", "services-rental"]:
        fx["categories"][k] = json.load(open(f"{SRC}/v9cat_{k}.json"))
    for q in ["lg전자", "위닉스-제로-s", "위닉스"]:
        d = json.load(open(f"{SRC}/v9search_{q}.json"))
        fx["entity_search"][q] = {"meta": d.get("meta", {}), "entities": d.get("entities", [])[:6]}
    for fid in ["8797a3d9-93b6-4e3c-a97c-d4d658fb43c2", "08b29feb-f7ea-4cef-8ff9-8b5755f7a0cb"]:
        ov = json.load(open(f"{SRC}/v9ov_{fid}.json"))
        fx["entity_overview"][fid] = {
            "meta": ov.get("meta", {}),
            "entity": {k: ov["entity"].get(k) for k in ["id", "slug", "name", "type", "description", "website", "region", "parent"]},
            "categories": ov.get("categories", [])[:6],
            "questions": [{k: q.get(k) for k in ["slug", "text", "status", "from_week", "to_week", "inclusion_rate_4w", "mean_rank"]} for q in ov.get("questions", [])[:6]],
            "co_mentions": ov.get("co_mentions", [])[:3],
            "sources": ov.get("sources", [])[:3],
            "regions": [], "trend": ov.get("trend", []), "runs": ov.get("runs", [])[:1], "partial": [],
        }
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(fx, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
