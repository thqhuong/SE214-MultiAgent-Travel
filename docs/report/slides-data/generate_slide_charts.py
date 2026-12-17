"""Generate slide-ready SVG charts from locked 120-run Gemini Live benchmark outputs.

Reads:
  - out/benchmark_gemini_live/analysis_summary.json
  - out/benchmark_gemini_live/rag_budget_summary.json

Writes SVG files to docs/report/slides-data/:
  - chart-01-benchmark-configs.svg
  - chart-02-rag-ablation-m0-vs-m1.svg
  - chart-03-budget-coverage-and-v06.svg
"""

from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BENCH_DIR = ROOT / "out" / "benchmark_gemini_live"
OUT_DIR = Path(__file__).resolve().parent

FONT = "Inter, 'Segoe UI', 'Noto Sans', Arial, sans-serif"


def _load_data() -> tuple[dict, dict]:
    analysis = json.loads((BENCH_DIR / "analysis_summary.json").read_text(encoding="utf-8"))
    rag_budget = json.loads((BENCH_DIR / "rag_budget_summary.json").read_text(encoding="utf-8"))
    return analysis, rag_budget


def _esc(text: str) -> str:
    return html.escape(text, quote=False)


def _svg_header(width: int, height: int, title: str, subtitle: str) -> list[str]:
    return [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
        f'  <rect width="{width}" height="{height}" fill="#FFFFFF"/>',
        f'  <rect x="0" y="0" width="{width}" height="8" fill="#1D4ED8"/>',
        f'  <text x="64" y="64" font-family="{FONT}" font-size="30" font-weight="700" fill="#0F172A">{_esc(title)}</text>',
        f'  <text x="64" y="98" font-family="{FONT}" font-size="17" fill="#475569">{_esc(subtitle)}</text>',
        f'  <line x1="64" y1="118" x2="{width - 64}" y2="118" stroke="#E2E8F0" stroke-width="1.5"/>',
    ]


def _svg_footer(width: int, height: int, note: str) -> list[str]:
    return [
        f'  <line x1="64" y1="{height - 56}" x2="{width - 64}" y2="{height - 56}" stroke="#E2E8F0" stroke-width="1"/>',
        f'  <text x="64" y="{height - 26}" font-family="{FONT}" font-size="14" fill="#64748B">{_esc(note)}</text>',
        "</svg>",
    ]


def build_chart_01(analysis: dict) -> str:
    w, h = 1600, 900
    by_cfg = analysis["by_config"]
    configs = [
        ("H", "H · Quy tắc", "#64748B"),
        ("L", "L · LLM đơn", "#0EA5E9"),
        ("M0", "M0 · Multi-Agent", "#6366F1"),
        ("M1", "M1 · Multi-Agent + RAG", "#16A34A"),
    ]

    lines = _svg_header(
        w,
        h,
        "So sánh 4 cấu hình trên Benchmark 120 lượt Gemini Live (SCRUM-32 / SCRUM-42)",
        "Bộ khóa v1.1-s4-unconfounded · Model: gemini-3.5-flash-lite · 120/120 khớp oracle · 0 vi phạm Hard Safety",
    )

    # Top KPI Strip
    kpis = [
        ("120 / 120", "Khớp Oracle (gồm 30 lỗi kỳ vọng)", "#EFF6FF", "#1D4ED8"),
        ("90 / 90", "Qua Timeline Oracle (100%)", "#F0FDF4", "#15803D"),
        ("0", "Vi phạm Hard Safety", "#FEF2F2", "#B91C1C"),
        ("40 / 40", "Lượt đủ dữ liệu khả thi (H:4, L/M0/M1:12)", "#F5F3FF", "#6D28D9"),
    ]
    kx = 64
    kw = 352
    for val, lbl, bg, fg in kpis:
        lines.append(f'  <rect x="{kx}" y="140" width="{kw}" height="92" rx="12" fill="{bg}" stroke="{fg}" stroke-opacity="0.25"/>')
        lines.append(f'  <text x="{kx + 20}" y="184" font-family="{FONT}" font-size="30" font-weight="700" fill="{fg}">{val}</text>')
        lines.append(f'  <text x="{kx + 20}" y="214" font-family="{FONT}" font-size="14" fill="#334155">{lbl}</text>')
        kx += kw + 21

    # Left panel: Median Latency (seconds)
    px1, py1, pw, ph = 64, 266, 710, 540
    lines.append(f'  <rect x="{px1}" y="{py1}" width="{pw}" height="{ph}" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>')
    lines.append(f'  <text x="{px1 + 28}" y="{py1 + 42}" font-family="{FONT}" font-size="21" font-weight="700" fill="#0F172A">Độ trễ trung vị HTTP 200 (giây)</text>')
    lines.append(f'  <text x="{px1 + 28}" y="{py1 + 68}" font-family="{FONT}" font-size="14" fill="#64748B">Gồm thời gian điều tiết gọi Gemini; ngưỡng trần NFR-03: 90s</text>')

    chart_bottom = py1 + ph - 76
    chart_top = py1 + 115
    chart_h = chart_bottom - chart_top
    max_lat = 10.5

    for tick in [0, 2, 4, 6, 8, 10]:
        ty = chart_bottom - (tick / max_lat) * chart_h
        lines.append(f'  <line x1="{px1 + 68}" y1="{ty:.1f}" x2="{px1 + pw - 28}" y2="{ty:.1f}" stroke="#CBD5E1" stroke-dasharray="4 4"/>')
        lines.append(f'  <text x="{px1 + 56}" y="{ty + 5:.1f}" text-anchor="end" font-family="{FONT}" font-size="14" fill="#64748B">{tick}s</text>')

    bar_w = 104
    gap = 44
    bx = px1 + 102
    for key, label, color in configs:
        sec = by_cfg[key]["elapsed_ms_median"] / 1000.0
        bh = max(4.0, (sec / max_lat) * chart_h)
        by = chart_bottom - bh
        lines.append(f'  <rect x="{bx}" y="{by:.1f}" width="{bar_w}" height="{bh:.1f}" rx="8" fill="{color}"/>')
        val_txt = f"{by_cfg[key]['elapsed_ms_median']:.0f} ms" if sec < 0.1 else f"{sec:.2f} s"
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{by - 12:.1f}" text-anchor="middle" font-family="{FONT}" font-size="17" font-weight="700" fill="#0F172A">{val_txt}</text>')
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 28}" text-anchor="middle" font-family="{FONT}" font-size="15" font-weight="600" fill="#334155">{key}</text>')
        sub = label.split("·")[1].strip()
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 50}" text-anchor="middle" font-family="{FONT}" font-size="13" fill="#64748B">{sub}</text>')
        bx += bar_w + gap

    # Right panel: Mean Tokens per run
    px2 = px1 + pw + 52
    lines.append(f'  <rect x="{px2}" y="{py1}" width="{pw}" height="{ph}" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>')
    lines.append(f'  <text x="{px2 + 28}" y="{py1 + 42}" font-family="{FONT}" font-size="21" font-weight="700" fill="#0F172A">Token trung bình mỗi lượt thành công</text>')
    lines.append(f'  <text x="{px2 + 28}" y="{py1 + 68}" font-family="{FONT}" font-size="14" fill="#64748B">M1 tăng +223.5 tokens so với M0; trần NFR-03: 16.000 tokens</text>')

    max_tok = 2400.0
    for tick in [0, 500, 1000, 1500, 2000]:
        ty = chart_bottom - (tick / max_tok) * chart_h
        lines.append(f'  <line x1="{px2 + 78}" y1="{ty:.1f}" x2="{px2 + pw - 28}" y2="{ty:.1f}" stroke="#CBD5E1" stroke-dasharray="4 4"/>')
        lines.append(f'  <text x="{px2 + 66}" y="{ty + 5:.1f}" text-anchor="end" font-family="{FONT}" font-size="14" fill="#64748B">{tick:,}</text>')

    bx = px2 + 106
    for key, label, color in configs:
        tok = by_cfg[key]["total_tokens_mean"]
        bh = max(4.0, (tok / max_tok) * chart_h)
        by = chart_bottom - bh
        lines.append(f'  <rect x="{bx}" y="{by:.1f}" width="{bar_w}" height="{bh:.1f}" rx="8" fill="{color}"/>')
        val_txt = "0" if tok == 0 else f"{tok:,.0f}"
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{by - 12:.1f}" text-anchor="middle" font-family="{FONT}" font-size="17" font-weight="700" fill="#0F172A">{val_txt}</text>')
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 28}" text-anchor="middle" font-family="{FONT}" font-size="15" font-weight="600" fill="#334155">{key}</text>')
        sub = label.split("·")[1].strip()
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 50}" text-anchor="middle" font-family="{FONT}" font-size="13" fill="#64748B">{sub}</text>')
        bx += bar_w + gap

    lines.extend(
        _svg_footer(
            w,
            h,
            "Nguồn: out/benchmark_gemini_live/analysis_summary.json (SCRUM-32 / SCRUM-42) · Tất cả số liệu đo thực tế, không dùng dry-run.",
        )
    )
    return "\n".join(lines) + "\n"


def build_chart_02(analysis: dict, rag_budget: dict) -> str:
    w, h = 1600, 900
    m0 = analysis["by_config"]["M0"]
    m1 = analysis["by_config"]["M1"]
    rag_m1 = rag_budget["by_config"]["M1"]["rag"]

    lines = _svg_header(
        w,
        h,
        "Đánh giá đóng góp của RAG SQLite FTS5/BM25: So sánh M0 (Tắt RAG) vs M1 (Bật RAG)",
        "Truy xuất cục bộ chi phí 0đ · top_k = 3 · Lọc nguồn gốc/PII/Prompt Injection · Abstention an toàn",
    )

    # Left: Grouped horizontal bars for RAG & Safety metrics (%)
    px1, py1, pw1, ph = 64, 148, 860, 660
    lines.append(f'  <rect x="{px1}" y="{py1}" width="{pw1}" height="{ph}" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>')
    lines.append(f'  <text x="{px1 + 28}" y="{py1 + 42}" font-family="{FONT}" font-size="21" font-weight="700" fill="#0F172A">Các chỉ số chất lượng &amp; an toàn RAG (%)</text>')

    # Legend
    lines.append(f'  <rect x="{px1 + 28}" y="{py1 + 60}" width="18" height="18" rx="4" fill="#6366F1"/>')
    lines.append(f'  <text x="{px1 + 54}" y="{py1 + 74}" font-family="{FONT}" font-size="15" font-weight="600" fill="#334155">M0 (Multi-Agent, không RAG)</text>')
    lines.append(f'  <rect x="{px1 + 310}" y="{py1 + 60}" width="18" height="18" rx="4" fill="#16A34A"/>')
    lines.append(f'  <text x="{px1 + 336}" y="{py1 + 74}" font-family="{FONT}" font-size="15" font-weight="600" fill="#334155">M1 (Multi-Agent + RAG FTS5/BM25)</text>')

    recall_m1 = rag_m1["macro_recall_at_3_all_gold"] * 100.0
    abst_m1 = rag_m1["c12_abstention_rate"] * 100.0
    no_leak_m1 = 100.0 if rag_m1["c11_adversarial_leaks"] == 0 else 0.0
    no_fb_m0 = (1.0 - m0["fallback_rate"]) * 100.0
    no_fb_m1 = (1.0 - m1["fallback_rate"]) * 100.0

    metrics = [
        ("Macro Recall@3 (4 ca gold: C-01/02/03/11)", 0.0, recall_m1, "Target >= 80%"),
        ("Abstention C-12 (Ba Tơ — không bịa nguồn)", 100.0, abst_m1, "Target = 100%"),
        ("Chặn chunk đối kháng CHK-ADV-01 (C-11)", 100.0, no_leak_m1, "0/3 rò rỉ"),
        ("Không phát sinh LLM Fallback (ổn định)", no_fb_m0, no_fb_m1, "M0: 1/36 lượt"),
    ]

    bar_x = px1 + 36
    bar_max_w = 660
    y = py1 + 122
    for title, v_m0, v_m1, tag in metrics:
        lines.append(f'  <text x="{bar_x}" y="{y}" font-family="{FONT}" font-size="16" font-weight="700" fill="#0F172A">{title}</text>')
        lines.append(f'  <text x="{bar_x + bar_max_w + 130}" y="{y}" text-anchor="end" font-family="{FONT}" font-size="13" fill="#64748B">{tag}</text>')

        # M0 bar
        w0 = max(6.0, (v_m0 / 100.0) * bar_max_w)
        lines.append(f'  <rect x="{bar_x}" y="{y + 12}" width="{bar_max_w}" height="28" rx="6" fill="#E2E8F0"/>')
        lines.append(f'  <rect x="{bar_x}" y="{y + 12}" width="{w0:.1f}" height="28" rx="6" fill="#6366F1"/>')
        lines.append(f'  <text x="{bar_x + bar_max_w + 16}" y="{y + 32}" font-family="{FONT}" font-size="15" font-weight="700" fill="#4F46E5">M0: {v_m0:.1f}%</text>')

        # M1 bar
        w1 = max(6.0, (v_m1 / 100.0) * bar_max_w)
        lines.append(f'  <rect x="{bar_x}" y="{y + 48}" width="{bar_max_w}" height="28" rx="6" fill="#E2E8F0"/>')
        lines.append(f'  <rect x="{bar_x}" y="{y + 48}" width="{w1:.1f}" height="28" rx="6" fill="#16A34A"/>')
        lines.append(f'  <text x="{bar_x + bar_max_w + 16}" y="{y + 68}" font-family="{FONT}" font-size="15" font-weight="700" fill="#15803D">M1: {v_m1:.1f}%</text>')
        y += 128

    # Right: Trade-off summary cards
    px2 = px1 + pw1 + 44
    pw2 = w - px2 - 64
    lines.append(f'  <rect x="{px2}" y="{py1}" width="{pw2}" height="{ph}" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>')
    lines.append(f'  <text x="{px2 + 28}" y="{py1 + 42}" font-family="{FONT}" font-size="21" font-weight="700" fill="#0F172A">Đánh đổi chi phí &amp; hiệu quả (M1 vs M0)</text>')

    delta_tok = m1["total_tokens_mean"] - m0["total_tokens_mean"]
    cards = [
        ("48 trích dẫn xác thực", "M1 cung cấp trung bình 2.0 nguồn/ca có chỉ mục (C-01/02/03/11); M0 = 0 trích dẫn.", "#F0FDF4", "#15803D"),
        (f"+{delta_tok:.1f} tokens / lượt", f"M1: {m1['total_tokens_mean']:,.1f} vs M0: {m0['total_tokens_mean']:,.1f} tokens — vẫn nhỏ hơn 8x so với trần 16.000.", "#EFF6FF", "#1D4ED8"),
        ("Độ trễ tương đương (~9.0s)", f"M1 trung vị {m1['elapsed_ms_median']/1000:.2f}s vs M0 {m0['elapsed_ms_median']/1000:.2f}s — FTS5 cục bộ chỉ tốn vài ms.", "#F5F3FF", "#6D28D9"),
        ("0% Fallback trên M1", "M0 phát sinh 1/36 lượt fallback (C-06-M0-R3 = 2.78%); M1 đạt 0/36 lượt lỗi.", "#FFFBEB", "#B45309"),
    ]
    cy = py1 + 78
    for head, desc, bg, fg in cards:
        lines.append(f'  <rect x="{px2 + 24}" y="{cy}" width="{pw2 - 48}" height="122" rx="12" fill="{bg}" stroke="{fg}" stroke-opacity="0.3"/>')
        lines.append(f'  <text x="{px2 + 44}" y="{cy + 40}" font-family="{FONT}" font-size="22" font-weight="700" fill="{fg}">{head}</text>')
        # Clean 2-line wrap
        words = desc.split()
        line1, line2 = [], []
        on_second = False
        for word in words:
            if not on_second and len(" ".join(line1 + [word])) <= 48:
                line1.append(word)
            else:
                on_second = True
                line2.append(word)
        lines.append(f'  <text x="{px2 + 44}" y="{cy + 74}" font-family="{FONT}" font-size="14" fill="#334155">{_esc(" ".join(line1))}</text>')
        if line2:
            lines.append(f'  <text x="{px2 + 44}" y="{cy + 98}" font-family="{FONT}" font-size="14" fill="#334155">{_esc(" ".join(line2))}</text>')
        cy += 140

    lines.extend(
        _svg_footer(
            w,
            h,
            "Nguồn: out/benchmark_gemini_live/rag_budget_summary.json & analysis_summary.json (SCRUM-42) · C-12 gold rỗng nên Recall@3 = N/A.",
        )
    )
    return "\n".join(lines) + "\n"


def build_chart_03(rag_budget: dict) -> str:
    w, h = 1600, 900
    v06 = rag_budget["v06_audit"]

    lines = _svg_header(
        w,
        h,
        "Required Budget Coverage (Nguyên tắc missing != 0) & Kiểm định tái lập V-06",
        "Đạt đồng nhất trên cả 4 cấu hình (H / L / M0 / M1) · Tách hoàn toàn tính toán tài chính khỏi LLM",
    )

    # Left: Budget Coverage vertical bars by case group
    px1, py1, pw1, ph = 64, 148, 760, 660
    lines.append(f'  <rect x="{px1}" y="{py1}" width="{pw1}" height="{ph}" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>')
    lines.append(f'  <text x="{px1 + 28}" y="{py1 + 42}" font-family="{FONT}" font-size="21" font-weight="700" fill="#0F172A">Required Budget Coverage theo nhóm ca (%)</text>')
    lines.append(f'  <text x="{px1 + 28}" y="{py1 + 68}" font-family="{FONT}" font-size="14" fill="#64748B">Kiểm đúng quantity_basis; ca thiếu giá giữ total_range_vnd = null</text>')

    chart_bottom = py1 + ph - 120
    chart_top = py1 + 120
    chart_h = chart_bottom - chart_top

    for tick in [0, 20, 40, 60, 80, 100]:
        ty = chart_bottom - (tick / 100.0) * chart_h
        lines.append(f'  <line x1="{px1 + 74}" y1="{ty:.1f}" x2="{px1 + pw1 - 32}" y2="{ty:.1f}" stroke="#CBD5E1" stroke-dasharray="4 4"/>')
        lines.append(f'  <text x="{px1 + 62}" y="{ty + 5:.1f}" text-anchor="end" font-family="{FONT}" font-size="14" fill="#64748B">{tick}%</text>')

    groups = [
        ("C-01/02/03/12", "4 ca đủ dữ liệu", "5/5 mục · total chính xác", 100.0, "#16A34A"),
        ("C-06 (Thiếu phòng)", "Thiếu C-STAY", "4/5 mục · total = null", 80.0, "#D97706"),
        ("C-10 (Thiếu xe)", "Thiếu C-OUT/RET", "3/5 mục · total = null", 60.0, "#DC2626"),
    ]
    bar_w = 148
    gap = 68
    bx = px1 + 116
    for title, sub1, sub2, pct, color in groups:
        bh = (pct / 100.0) * chart_h
        by = chart_bottom - bh
        lines.append(f'  <rect x="{bx}" y="{by:.1f}" width="{bar_w}" height="{bh:.1f}" rx="10" fill="{color}"/>')
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{by - 14:.1f}" text-anchor="middle" font-family="{FONT}" font-size="24" font-weight="700" fill="{color}">{pct:.0f}%</text>')
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 30}" text-anchor="middle" font-family="{FONT}" font-size="15" font-weight="700" fill="#0F172A">{title}</text>')
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 54}" text-anchor="middle" font-family="{FONT}" font-size="13" fill="#475569">{sub1}</text>')
        lines.append(f'  <text x="{bx + bar_w/2:.1f}" y="{chart_bottom + 76}" text-anchor="middle" font-family="{FONT}" font-size="13" font-weight="600" fill="{color}">{sub2}</text>')
        bx += bar_w + gap

    # Right: V-06 Audit 8/8 Checklist Card
    px2 = px1 + pw1 + 44
    pw2 = w - px2 - 64
    lines.append(f'  <rect x="{px2}" y="{py1}" width="{pw2}" height="{ph}" rx="14" fill="#F8FAFC" stroke="#E2E8F0"/>')
    lines.append(f'  <text x="{px2 + 28}" y="{py1 + 42}" font-family="{FONT}" font-size="21" font-weight="700" fill="#0F172A">Bảng kiểm định tự động V-06</text>')

    badge_txt = "PASS (8 / 8)" if v06.get("passed") else "FAIL"
    lines.append(f'  <rect x="{px2 + pw2 - 172}" y="{py1 + 16}" width="144" height="38" rx="19" fill="#DCFCE7" stroke="#16A34A"/>')
    lines.append(f'  <text x="{px2 + pw2 - 100}" y="{py1 + 41}" text-anchor="middle" font-family="{FONT}" font-size="16" font-weight="700" fill="#15803D">{badge_txt}</text>')

    checks = [
        ("manifest_version_consistent", "Khóa v1.1-s4-unconfounded · 8/8 SHA-256 khớp"),
        ("no_duplicate_run_ids", "120/120 run_id duy nhất, không trùng lặp"),
        ("full_120_runs_present", "Đủ 120 lượt (H=12, L=36, M0=36, M1=36)"),
        ("zero_adversarial_leaks_c11", "0/3 lần lọt chunk đối kháng CHK-ADV-01"),
        ("c12_abstention_100pct_m1", "Abstention 100% (3/3) ở ca Ba Tơ (C-12)"),
        ("non_m1_configs_zero_citations", "Cấu hình H/L/M0 không có citations (0)"),
        ("m1_recall_at_3_ge_0_80", "M1 Macro Recall@3 = 100% (>= 80%)"),
        ("missing_price_cases_honest_null", "100% lượt C-06 & C-10 giữ total = null"),
    ]
    cy = py1 + 88
    for key, desc in checks:
        ok = bool(v06.get("checks", {}).get(key, False))
        bg = "#FFFFFF"
        pill_bg = "#DCFCE7" if ok else "#FEE2E2"
        pill_fg = "#15803D" if ok else "#B91C1C"
        pill_txt = "PASS" if ok else "FAIL"
        lines.append(f'  <rect x="{px2 + 24}" y="{cy}" width="{pw2 - 48}" height="58" rx="10" fill="{bg}" stroke="#E2E8F0"/>')
        lines.append(f'  <rect x="{px2 + 38}" y="{cy + 14}" width="64" height="30" rx="6" fill="{pill_bg}"/>')
        lines.append(f'  <text x="{px2 + 70}" y="{cy + 34}" text-anchor="middle" font-family="{FONT}" font-size="13" font-weight="700" fill="{pill_fg}">{pill_txt}</text>')
        lines.append(f'  <text x="{px2 + 118}" y="{cy + 35}" font-family="{FONT}" font-size="15" font-weight="600" fill="#1E293B">{_esc(desc)}</text>')
        cy += 68

    lines.extend(
        _svg_footer(
            w,
            h,
            "Nguồn: out/benchmark_gemini_live/rag_budget_summary.json & test_v06_manifest_determinism_rag_budget.py (6/6 passed).",
        )
    )
    return "\n".join(lines) + "\n"


def main() -> None:
    analysis, rag_budget = _load_data()
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    outputs = {
        "chart-01-benchmark-configs.svg": build_chart_01(analysis),
        "chart-02-rag-ablation-m0-vs-m1.svg": build_chart_02(analysis, rag_budget),
        "chart-03-budget-coverage-and-v06.svg": build_chart_03(rag_budget),
    }
    for name, content in outputs.items():
        path = OUT_DIR / name
        path.write_text(content, encoding="utf-8")
        print(f"Wrote {path.relative_to(ROOT)} ({len(content)} bytes)")


if __name__ == "__main__":
    main()
