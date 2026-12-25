#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""scripts/build_page_og.py — 카테고리·브랜드·모델·상태·디자인 페이지 전용 og:image (1200×630 PNG, v2.5).

site(server.js)의 pageOgPng(origin, key) 가 가리키는 og/p_{key}.png 를 만듭니다.
브라우저(Chromium)에서 1200×630 HTML 카드를 그대로 렌더해 저장합니다.
실행: python3 scripts/build_page_og.py
"""
import json
import os
import subprocess
from pathlib import Path

os.environ.setdefault("PLAYWRIGHT_BROWSERS_PATH", "/workspace/.pw-browsers")
os.environ.setdefault("LD_LIBRARY_PATH", "/workspace/.local/chromium-libs/usr/lib/x86_64-linux-gnu:/workspace/.local/chromium-libs/lib/x86_64-linux-gnu")

from playwright.sync_api import sync_playwright  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "og"
NODE = os.environ.get("NODE_BIN") or "/workspace/tools/node-v20.18.1-linux-x64/bin/node"
KEA = json.loads((ROOT / "data" / "kea_power_index.json").read_text(encoding="utf-8"))

CAT_KO = {"dehumidifier": "제습기", "air_purifier": "공기청정기", "vacuum": "전기진공청소기"}

# 모델 페이지 키: 서버 demoModelLinks() 와 같은 6개 (B/C)
def model_cards():
    code = r"""
const s=require('./server.js'); const K=require('./lib/kepco_tariff.js');
const ml=s.demoModelLinks().models;
console.log(JSON.stringify(ml.map(x=>{const m=s.findKeaModel(x.cat,x.model); const d=K.deltaForProduct(360,m.monthly_kwh,12); return {...x, no:m.no, kwh:m.monthly_kwh, grade:m.grade, completed_at:m.completed_at, delta:d.deltaBill, annual:d.deltaBill*12, after:d.after.kwh};})));
"""
    out = subprocess.check_output([NODE, "-e", code], cwd=str(ROOT), text=True).strip()
    return json.loads(out)


CARDS = []
# 카테고리
CARDS.append(("c-products-home-air", "카테고리 허브 · 제습기·공기청정기", "공기청정기 및 냉난방 가전", "질문별 AI 추천 1위 가전의 월 추가 고지서", "360kWh · 12월 기준 · 한국에너지공단 공시 4,650모델"))
CARDS.append(("c-products-home-vacuums", "카테고리 허브 · 전기진공청소기", "청소기 및 로봇청소기", "공시 299개 모델 중 1등급은 0개 — AI 1위와 월 추가 고지서", "360kWh · 12월 기준 · 한국에너지공단 공시"))
# 엔티티
CARDS.append(("e-lgjeonja", "브랜드 · 제습기·청소기", "LG전자", "GenRank AI 추천 1위 · KEA 공시 제품별 월 추가 고지서", "측정주 2026-12-20 · /ko-kr/e/lg전자"))
CARDS.append(("e-winix", "브랜드 · 공기청정기", "위닉스", "AI 추천 1위 · 최근 1등급 최저 9.38kWh > 자사 평균 8.18kWh", "측정주 2026-12-20 · KEA 공시 187개 모델 평균"))
CARDS.append(("e-winix-zero-s", "제품 · 공기청정기", "위닉스 제로 S", "GenRank 추천 1위 · 360kWh 가구 +2,060원/월", "측정주 2026-12-20 · KEA 공시 8.18kWh"))
CARDS.append(("e-samsung", "브랜드", "삼성", "GenRank AI 추천 순위 · KEA 공시 제원", "측정주 2026-12-20"))
CARDS.append(("e-samsung-bluesky-3100", "제품 · 공기청정기", "삼성전자 블루스카이 3100", "GenRank 추천 상위 · KEA 공시 제품별 월 추가 고지서", "측정주 2026-12-20"))
# 안내
CARDS.append(("states", "상태 안내 · 10가지", "10개 상태 분기", "정상 · 누진 절벽 · 슈퍼유저 · 하계 완화 · 비가전 · API 오류 · 빈 응답 · 폴백 · 404", "한 달 뒤 고지서"))
CARDS.append(("design", "디자인 명세", "390×844 실측 디자인", "미색 #F2EEE5 · 먹색 #191C1D · 주홍 #C94A26 · 탈-AI 체크리스트 0건", "한 달 뒤 고지서"))
# 모델
for m in model_cards():
    key = f"m-{m['cat']}-{m['no']}"
    cat = CAT_KO[m['cat']]
    grade = f"{m['grade']}등급" if m.get('grade') is not None else "등급 없음"
    CARDS.append((key, f"한국에너지공단 공시 · {cat}", f"{m['brand']} {m['model']}", f"월 {m['kwh']:.2f}kWh · {grade} · 360kWh 가구 +{m['delta']:,}원/월 · 연 {m['annual']:,}원", f"{m['completed_at']} 공시 · 품목번호 {m['no']}"))


def html_card(kicker, title, sub, foot):
    return f"""<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>
html,body{{margin:0;padding:0;background:#F2EEE5;color:#191C1D;width:1200px;height:630px;overflow:hidden}}
.wrap{{box-sizing:border-box;width:1200px;height:630px;border:10px solid #191C1D;padding:44px 56px;display:flex;flex-direction:column;justify-content:space-between}}
.top{{display:flex;justify-content:space-between;align-items:baseline;border-bottom:4px solid #191C1D;padding-bottom:14px}}
.brand{{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-weight:700;font-size:34px}}
.kicker{{font-size:24px;font-weight:700;color:#9E3618;letter-spacing:.01em}}
h1{{font-family:Georgia,"Nanum Myeongjo","Noto Serif KR",serif;font-weight:700;font-size:76px;line-height:1.14;margin:18px 0 0;letter-spacing:-.01em}}
.sub{{font-size:34px;line-height:1.35;font-weight:600;margin:18px 0 0;color:#191C1D}}
.spacer{{flex:1}}
.foot{{display:flex;justify-content:space-between;border-top:2px solid #C9C1AE;padding-top:14px;font-size:23px;color:#3B4042}}
</style></head><body><div class="wrap">
<div><div class="top"><span class="brand">한 달 뒤 고지서</span><span class="kicker">{kicker}</span></div>
<h1>{title}</h1><p class="sub">{sub}</p></div>
<div class="foot"><span>{foot}</span><span>출처: GenRank.com</span></div>
</div></body></html>"""


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        for key, kicker, title, sub, foot in CARDS:
            page.set_content(html_card(kicker, title, sub, foot), wait_until="load")
            fp = OUT / f"p_{key}.png"
            page.screenshot(path=str(fp), clip={"x": 0, "y": 0, "width": 1200, "height": 630})
            print("wrote", fp.name, fp.stat().st_size)
        browser.close()


if __name__ == "__main__":
    main()
