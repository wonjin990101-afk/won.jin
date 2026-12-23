#!/usr/bin/env python3
"""tests/fixtures/genrank_mock.json — tests/verify.py 모의 GenRank 서버용 실측 응답 축약본
원본: 2026-12-23 GenRank API v2 실응답(측정주 2026-12-20 / 전주 2026-12-13, 교차 질문 3개 최신 응답)을
monetization/genrank-citation-lens/data/genrank-editions/2026-12-20.json 에서 읽어 축약한다.
response_text·citations 는 축약/제거하고, responses[].entities(모델명·rank)는 원문 그대로 보존한다.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EDITION = os.path.join(ROOT, "data", "genrank-editions", "2026-12-20.json")
OUT = os.path.join(ROOT, "tests", "fixtures", "genrank_mock.json")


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
    ed = json.load(open(EDITION, encoding="utf-8"))
    fx = {"questions": {}}
    for slug, q in ed["questions"].items():
        fx["questions"][slug] = {}
        for which in ("current", "prev"):
            d = q.get(which)
            if d:
                fx["questions"][slug][d["week_start"]] = trim_results(d)
    for slug, cq in (ed.get("crossQuestions") or {}).items():
        d = cq.get("current")
        if d:
            fx["questions"].setdefault(slug, {})[d["week_start"]] = trim_results(d)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(fx, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT, os.path.getsize(OUT), "bytes", "slugs", list(fx["questions"].keys()))


if __name__ == "__main__":
    main()
