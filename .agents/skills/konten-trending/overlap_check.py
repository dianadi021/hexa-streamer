#!/usr/bin/env python3
"""Ukur seberapa banyak teks artikel yang disalin dari transkrip sumber.

Membandingkan potongan 8 kata berurutan (shingle). Persentase = shingle artikel yang juga ada di transkrip.
Pemakaian: python3 -B overlap_check.py <artikel.html> <transkrip.txt> [--max 2]
Exit 1 jika persentase melebihi --max.
"""

from __future__ import annotations

import argparse
import html
import re
import sys
from pathlib import Path

SHINGLE_SIZE = 8


def to_words(text: str) -> list[str]:
    text = re.sub(r"<script.*?</script>|<style.*?</style>|<!--.*?-->", " ", text, flags=re.DOTALL | re.IGNORECASE)
    text = html.unescape(re.sub(r"<[^>]+>", " ", text))
    return re.findall(r"[0-9a-zA-ZÀ-ÿ]+", text.lower())


def shingles(words: list[str]) -> set[tuple[str, ...]]:
    return {tuple(words[i : i + SHINGLE_SIZE]) for i in range(len(words) - SHINGLE_SIZE + 1)}


def overlap_percent(article: str, source: str) -> float:
    article_shingles = shingles(to_words(article))
    if not article_shingles:
        return 0.0
    return 100.0 * len(article_shingles & shingles(to_words(source))) / len(article_shingles)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("article")
    parser.add_argument("source")
    parser.add_argument("--max", type=float, default=2.0, help="Batas persen kesamaan (default 2)")
    args = parser.parse_args(argv)
    pct = overlap_percent(Path(args.article).read_text(encoding="utf-8"), Path(args.source).read_text(encoding="utf-8"))
    verdict = "PASS" if pct <= args.max else "FAIL"
    print(f"[{verdict}] Kesamaan dengan sumber: {pct:.1f}% (batas {args.max:.1f}%)")
    return 0 if verdict == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
