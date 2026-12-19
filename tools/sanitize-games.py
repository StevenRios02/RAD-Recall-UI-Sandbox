#!/usr/bin/env python3
"""Sanitize the updated anatomy-game HTML files for the design sandbox.

Usage:  python3 -I tools/sanitize-games.py "<path to 'RAD Recall Anatomy Games' folder>"

Reads the updated games (read-only), replaces every embedded question-bank item
(id, question text, options, answer index, rationale) with synthetic placeholders,
neutralizes the wording that cites the internal question bank, and writes the result
to public/games/library/<slug>-standalone.html. Everything else in each game
(drawings, radiographs, Explore/Quiz logic, scoring, styles) is copied byte-for-byte.
The original archive is never modified. Needs no network access.
"""
import json, os, re, sys

SRC = sys.argv[1]
DEST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "games", "library")
ITEMS = 10  # placeholders per game (the page deals 5 at a time)

def slug(name): return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")

def part_of(name):
    return re.sub(r" X-ray Labeling$", "", re.sub(r"^Meet the ", "", name)).lower()

def placeholders(key, part):
    items = []
    for k in range(1, ITEMS + 1):
        long_stem = k % 4 == 0
        stem = f"Sample question {k} about the {part}. Which option is the placeholder answer?"
        if long_stem:
            stem += " This longer placeholder stem exists only to test wrapping of multi-line question text in narrow layouts and dense panels.\n1. Placeholder statement one\n2. Placeholder statement two"
        opts = [f"Sample option {c}" + (" with longer placeholder wording to test wrapping" if long_stem and c == "C" else "") for c in "ABCD"]
        items.append({"id": f"SAMPLE-{key}-{k:02d}", "t": stem, "o": opts, "a": (k * 3) % 4,
                      "w": f"Sample rationale for placeholder item {k}. Replace with reviewed content in the real application."})
    return items

REPLACEMENTS = [
    (r"five exam-style questions from the Rad Recall question bank", "five synthetic placeholder questions (sample content only)"),
    (r"\(Question bank item ", "(Sample item "),
    (r"practice questions from the question bank", "practice questions from the synthetic placeholder set"),
    (r"5 bank questions about this body part", "5 placeholder questions about this body part"),
]

def main():
    done = []
    for folder in ("Learn the Anatomy", "X-ray Labeling"):
        for f in sorted(os.listdir(os.path.join(SRC, folder))):
            if f.startswith("_") or not f.endswith(".html"): continue
            name = f[:-5]
            text = open(os.path.join(SRC, folder, f), encoding="utf-8").read()
            pat = re.compile(r"^const BANK = \[.*\];[ \t]*$", re.M)
            if len(pat.findall(text)) != 1: raise SystemExit(f"{f}: expected exactly one BANK line")
            key = slug(name)
            bank = "const BANK = " + json.dumps(placeholders(key, part_of(name)), ensure_ascii=True) + ";"
            text = pat.sub(lambda _m: bank, text)
            for old, new in REPLACEMENTS: text = re.sub(old, new, text)
            out = os.path.join(DEST, key + "-standalone.html")
            with open(out, "w", encoding="utf-8", newline="") as fh: fh.write(text)
            done.append((folder, name, os.path.basename(out)))
    print(json.dumps(done, indent=1))

main()
