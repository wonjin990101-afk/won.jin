#!/usr/bin/env python3
"""data/kea_power_index.json 빌더 — 한국에너지공단(KEA) 효율등급 공시 실측 자료

출처: https://eep.energy.or.kr/certification/certi_list_{품목번호}.aspx 의 '엑셀로 내보내기'
      (./certi_excel_{품목번호}.aspx?searchfield=&searchword= → EUC-KR HTML 표)
  - 145 제습기      : 2,009개 모델 · 제습효율(L/kWh) · 1시간소비전력량(Wh) · 월간에너지비용(원) · 효율등급 · 완료일
  - 121 공기청정기  : 2,342개 모델 · 효율등급 · 표준사용면적(㎡) · 연간에너지비용(원) · 완료일
  - 115 전기진공청소기: 299개 모델 · 측정소비전력(W) · 연간에너지비용(원) · 최대흡입일률(W) · 효율등급 · 완료일

정규화 (「효율관리기자재 운용규정」 별표 1 환산단가 160원/kWh):
  - 제습기  : 월간에너지비용(원) ÷ 160 = 월간 소비전력량(kWh/월)   [1시간소비전력량(Wh)도 원값 보존]
  - 공기청정기: 연간에너지비용(원) ÷ 160 ÷ 12 = 월간 소비전력량(kWh/월)
  - 전기진공청소기: 연간에너지비용(원) ÷ 160 ÷ 12 = 월간 소비전력량(kWh/월)

실행: python3 tests/build_kea_index.py  (네트워크 또는 캐시 monetization/_work_citation/eep_excel_{n}.bin 사용)
"""
import html
import json
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE_DIR = os.path.join(os.path.dirname(ROOT), "_work_citation")
OUT = os.path.join(ROOT, "data", "kea_power_index.json")
RATE = 160.0
COLLECTED_AT = "2026-12-23"
ITEMS = [
    ("dehumidifier", 145, "제습기"),
    ("air_purifier", 121, "공기청정기"),
    ("vacuum", 115, "전기진공청소기"),
]
EXCEL_URL = "https://eep.energy.or.kr/certification/certi_excel_{n}.aspx?searchfield=&searchword="
LIST_URL = "https://eep.energy.or.kr/certification/certi_list_{n}.aspx"


def fetch(n):
    path = os.path.join(CACHE_DIR, f"eep_excel_{n}.bin")
    if os.path.exists(path) and os.path.getsize(path) > 10000:
        return open(path, "rb").read()
    req = urllib.request.Request(EXCEL_URL.format(n=n), headers={"User-Agent": "Mozilla/5.0"})
    data = urllib.request.urlopen(req, timeout=120).read()
    os.makedirs(CACHE_DIR, exist_ok=True)
    open(path, "wb").write(data)
    return data


def parse_table(raw):
    s = raw.decode("cp949", errors="replace")

    def cells(row):
        out = []
        for td in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", row, re.S | re.I):
            t = re.sub(r"<[^>]+>", "", td)
            t = html.unescape(t).replace("\xa0", " ")
            out.append(re.sub(r"\s+", " ", t).strip())
        return out

    rows = re.findall(r"<tr[^>]*>(.*?)</tr>", s, re.S | re.I)
    # 첫 행은 '제품 상세 항목' 제목 행, 두 번째 행이 헤더
    hdr_idx = 0
    for i, r in enumerate(rows[:4]):
        if "업체명" in cells(r):
            hdr_idx = i
            break
    hdr = [h.replace(" ", "") for h in cells(rows[hdr_idx])]
    out = []
    for r in rows[hdr_idx + 1:]:
        c = cells(r)
        if len(c) < 5:
            continue
        out.append(dict(zip(hdr, c)))
    return hdr, out


def num(s):
    if s is None:
        return None
    t = str(s).replace(",", "").replace("원", "").strip()
    if t == "" or t == "-":
        return None
    try:
        return float(t)
    except ValueError:
        return None


def clean_brand(raw):
    s = (raw or "").strip()
    s = re.sub(r"\(주\)|㈜|주식회사|\(유\)|유한회사|유한책임회사|\(사\)", "", s)
    s = re.sub(r"\s+(인천공장|화성캠퍼스|광주지점|2공장|공장)$", "", s)
    s = re.sub(r"(인천공장|화성캠퍼스|광주지점|2공장|공장)$", "", s)
    return re.sub(r"\s+", " ", s).strip()


MANUAL_ALIASES = {
    "엘지": "LG전자", "LG": "LG전자", "LG 휘센": "LG전자", "휘센": "LG전자", "LGThinQ": "LG전자", "LG ThinQ": "LG전자",
    "삼성": "삼성전자", "Samsung Electronics": "삼성전자", "Samsung": "삼성전자",
    "Cuckoo Electronics": "쿠쿠홈시스", "쿠쿠전자": "쿠쿠홈시스",
    "Dyson": "다이슨코리아", "Xiaomi": "샤오미테크놀로지코리아", "Dreame": "드리미테크놀로지코리아",
    "Philips": "필립스코리아", "Miele": "밀레코리아", "Electrolux": "일렉트로룩스코리아",
    "위니아딤채": "위니아", "위니아": "위니아전자",
    "에어메이드": "에어메이드", "오아": "오아투엑스",
}


def build_category(cat, n, name_ko):
    raw = fetch(n)
    hdr, rows = parse_table(raw)
    models = []
    skipped = 0
    for r in rows:
        brand_raw = r.get("업체명", "")
        brand = clean_brand(brand_raw)
        model = (r.get("모델명") or "").strip()
        no = (r.get("신청번호") or r.get("번호") or "").strip()
        completed = (r.get("완료일자") or "").strip() or None
        grade = num(r.get("효율등급") or r.get("[효율등급]"))
        grade = int(grade) if grade is not None and grade == int(grade) else (grade if grade is not None else None)

        if cat == "dehumidifier":
            cost = num(r.get("월간에너지비용(원)"))
            wh = num(r.get("1시간소비전력량(Wh)"))
            if cost is None or not model:
                skipped += 1
                continue
            monthly_kwh = round(cost / RATE, 2)
            entry = {
                "brand": brand, "brand_raw": brand_raw, "model": model, "no": no,
                "grade": grade, "monthly_kwh": monthly_kwh,
                "label_monthly_cost": int(round(cost)), "label_annual_cost": int(round(cost * 12)),
                "raw_value": wh, "raw_unit": "1시간소비전력량(Wh)",
                "efficiency": (r.get("제습효율(L/kWh)") or "").strip() or None,
                "capacity": (r.get("정격제습능력(L)") or "").strip() or None,
                "completed_at": completed,
            }
        else:
            annual = num(r.get("연간에너지비용(원)"))
            if annual is None or not model:
                skipped += 1
                continue
            monthly_kwh = round(annual / RATE / 12, 2)
            entry = {
                "brand": brand, "brand_raw": brand_raw, "model": model, "no": no,
                "grade": grade, "monthly_kwh": monthly_kwh,
                "label_monthly_cost": int(round(annual / 12.0)), "label_annual_cost": int(round(annual)),
                "raw_value": num(r.get("측정소비전력(W)")) if cat == "vacuum" else num(r.get("표준사용면적(㎡)")),
                "raw_unit": "측정소비전력(W)" if cat == "vacuum" else "표준사용면적(㎡)",
                "completed_at": completed,
            }
            if cat == "vacuum":
                entry["suction_w"] = num(r.get("최대흡입일률(W)"))
            else:
                entry["area_m2"] = num(r.get("표준사용면적(㎡)"))
        models.append(entry)

    # 브랜드 평균
    by_brand = {}
    for m in models:
        by_brand.setdefault(m["brand"], []).append(m)
    brand_avg = {}
    look = {}
    for b, lst in by_brand.items():
        kwhs = [x["monthly_kwh"] for x in lst]
        grades = [x["grade"] for x in lst if isinstance(x["grade"], (int, float))]
        # 1등급 대안: 최근 24개월(2024-12-23 이후) 완료 1등급 중 월간 kWh 최저 → 없으면 전체 1등급 최저
        g1 = [x for x in lst if x["grade"] == 1]
        recent = [x for x in g1 if (x.get("completed_at") or "") >= "2024-12-23"]
        pool = recent or g1
        best = min(pool, key=lambda x: (x["monthly_kwh"], x.get("completed_at") or "")) if pool else None
        brand_avg[b] = {
            "monthly_kwh": round(sum(kwhs) / len(kwhs), 2),
            "sample_count": len(lst),
            "grade_avg": round(sum(grades) / len(grades), 2) if grades else None,
            "min_kwh": min(kwhs), "max_kwh": max(kwhs),
            "best_1st_model": best["model"] if best else None,
            "best_1st_monthly_kwh": best["monthly_kwh"] if best else None,
            "best_1st_label_monthly_cost": best["label_monthly_cost"] if best else None,
            "best_1st_grade": best["grade"] if best else None,
            "best_1st_completed_at": best.get("completed_at") if best else None,
            "best_1st_no": best.get("no") if best else None,
            "latest_completed_at": max([x.get("completed_at") or "" for x in lst]) or None,
        }
        look[b] = b

    # 별칭: 브랜드 키에서 파생 + 수동 별칭(그 품목에 있는 브랜드만)
    derived = {}
    for b in by_brand:
        derived[b] = b
        if b.endswith("코리아"):
            derived.setdefault(b[:-3], b)
        if b.endswith("전자"):
            derived.setdefault(b[:-2], b)
        if b.endswith("홈시스"):
            derived.setdefault(b[:-3], b)
        if b.startswith("오텍"):
            derived.setdefault(b[2:], b)
        if "테크놀로지코리아" in b:
            derived.setdefault(b.split("테크놀로지")[0], b)
        if b.endswith("전자주식회사"):
            pass
    for alias, target in MANUAL_ALIASES.items():
        if target in by_brand:
            derived[alias] = target
    # 특冲冲: '위니아' 키가 있는 품목은 '위니아'→'위니아' 유지(수동 별칭이 덮지 않도록)
    if "위니아" in by_brand:
        derived["위니아"] = "위니아"
    if "쿠쿠홈시스" in by_brand:
        derived["쿠쿠"] = "쿠쿠홈시스"

    dates = sorted([m["completed_at"] for m in models if m.get("completed_at")])
    stats = {
        "item_no": n, "name_ko": name_ko, "export_url": EXCEL_URL.format(n=n), "list_url": LIST_URL.format(n=n),
        "models": len(models), "brands": len(by_brand), "skipped": skipped,
        "earliest_completed_at": dates[0] if dates else None, "latest_completed_at": dates[-1] if dates else None,
        "columns": hdr,
    }
    return models, brand_avg, derived, stats


def main():
    out = {
        "meta": {
            "source": "한국에너지공단 효율관리제도(eep.energy.or.kr) 효율등급 공시 목록 — 엑셀 내보내기 실측",
            "collected_at": COLLECTED_AT,
            "conversion_rate_krw_per_kwh": RATE,
            "legal_basis": "효율관리기자재 운용규정 별표 1 (에너지비용 환산단가 160원/kWh)",
            "categories": {},
        },
        "normalization_formulas": {
            "dehumidifier": "월간에너지비용(원) ÷ 160원/kWh = 월간 소비전력량(kWh/월) — 공시된 월간에너지비용 그대로, 1시간소비전력량(Wh) 원값 보존",
            "air_purifier": "연간에너지비용(원) ÷ 160원/kWh ÷ 12 = 월간 소비전력량(kWh/월)",
            "vacuum": "연간에너지비용(원) ÷ 160원/kWh ÷ 12 = 월간 소비전력량(kWh/월)",
        },
        "models": {},
        "brand_averages": {},
        "brand_lookup": {},
    }
    for cat, n, name_ko in ITEMS:
        models, brand_avg, lookup, stats = build_category(cat, n, name_ko)
        out["models"][cat] = models
        out["brand_averages"][cat] = brand_avg
        out["brand_lookup"][cat] = lookup
        out["meta"]["categories"][cat] = stats
        print(f"{cat}: {len(models)} models, {len(brand_avg)} brands, {stats['earliest_completed_at']} ~ {stats['latest_completed_at']}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", OUT, os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    sys.exit(main())
