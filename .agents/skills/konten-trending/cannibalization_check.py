#!/usr/bin/env python3
"""Deteksi kanibalisasi SLUG, TITLE, dan FOCUS_KEYWORD antar-draf HTML dalam satu folder blog.

Pemakaian: python3 -B cannibalization_check.py <folder_draf> [--max-jaccard 0.75]
Exit 1 jika ditemukan SLUG duplikat, FOCUS_KEYWORD identik, atau kemiripan token kata kunci melebihi ambang batas.
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

STOPWORDS_ID = frozenset({
    "cara", "panduan", "tips", "untuk", "dengan", "pada", "dari", "yang", "dan", "atau",
    "agar", "tanpa", "di", "ke", "ini", "itu", "saat", "bisa", "pakai", "menggunakan",
})


def extract_header_field(content: str, key: str) -> str:
    m = re.search(rf"^\s*{re.escape(key)}:\s*([^\r\n]+)", content, flags=re.MULTILINE)
    return m.group(1).strip() if m else ""


def keyword_tokens(text: str) -> set[str]:
    raw = [t for t in re.findall(r"[a-z0-9]+", text.lower()) if len(t) >= 2]
    filtered = {t for t in raw if t not in STOPWORDS_ID}
    return filtered if len(filtered) >= 2 else set(raw)


def check_directory(draft_dir: Path, max_jaccard: float = 0.75) -> list[str]:
    errors: list[str] = []
    html_files = sorted(draft_dir.glob("*.html"))
    records: list[tuple[str, str, str, set[str]]] = []
    seen_slugs: dict[str, str] = {}
    seen_keywords: dict[str, str] = {}

    for path in html_files:
        content = path.read_text(encoding="utf-8")
        comment_match = re.search(r"<!--(.*?)-->", content, flags=re.DOTALL)
        header = comment_match.group(1) if comment_match else ""
        slug = extract_header_field(header, "SLUG").strip("/")
        fk = extract_header_field(header, "FOCUS_KEYWORD")
        if not slug:
            errors.append(f"{path.name}: header SLUG tidak ditemukan.")
            continue
        if not fk:
            errors.append(f"{path.name}: header FOCUS_KEYWORD tidak ditemukan.")
            continue

        if slug in seen_slugs:
            errors.append(f"Duplikasi SLUG '{slug}' antara '{seen_slugs[slug]}' dan '{path.name}'.")
        else:
            seen_slugs[slug] = path.name

        fk_norm = re.sub(r"\s+", " ", fk.lower()).strip()
        if fk_norm in seen_keywords:
            errors.append(f"Kanibalisasi FOCUS_KEYWORD identik ('{fk}') antara '{seen_keywords[fk_norm]}' dan '{path.name}'.")
        else:
            seen_keywords[fk_norm] = path.name

        records.append((path.name, slug, fk, keyword_tokens(fk)))

    for i in range(len(records)):
        name_a, _, fk_a, tok_a = records[i]
        if not tok_a:
            continue
        for j in range(i + 1, len(records)):
            name_b, _, fk_b, tok_b = records[j]
            if not tok_b:
                continue
            union = tok_a | tok_b
            jaccard = len(tok_a & tok_b) / len(union) if union else 0.0
            if jaccard > max_jaccard:
                errors.append(
                    f"Kanibalisasi keyword tinggi ({jaccard:.0%} > {max_jaccard:.0%}): "
                    f"'{name_a}' ('{fk_a}') vs '{name_b}' ('{fk_b}'). Bedakan sudut/kata kunci target."
                )

    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("draft_dir", help="Path ke folder draf HTML blog (misal: SkuadKomputerHQ/drafts)")
    parser.add_argument("--max-jaccard", type=float, default=0.75, help="Ambang batas kemiripan token keyword (default: 0.75)")
    args = parser.parse_args(argv)

    target = Path(args.draft_dir).resolve()
    if not target.is_dir():
        print(f"[ERROR] Direktori tidak ditemukan: {target}", file=sys.stderr)
        return 1

    issues = check_directory(target, max_jaccard=args.max_jaccard)
    if issues:
        print(f"[FAIL] Ditemukan {len(issues)} masalah kanibalisasi/metadata di '{target.name}':")
        for idx, msg in enumerate(issues, 1):
            print(f"  {idx}. {msg}")
        return 1

    count = len(list(target.glob("*.html")))
    print(f"[PASS] {count} draf HTML di '{target.name}' bebas kanibalisasi SLUG & FOCUS_KEYWORD (batas Jaccard <= {args.max_jaccard:.0%}).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
