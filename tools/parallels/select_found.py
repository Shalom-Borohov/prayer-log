import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path[:0] = [str(Path(__file__).parent), str(Path(__file__).parent / "search")]

from build_app_data import load_texts, segment_key
from confidence import SHOWN_CONFIDENCE
from seal_links import parse

LAW_KINDS = {"ein mishpat", "ein mishpat / ner mitsvah"}
LAW_CATEGORY = "Halakhah"
SKIPPED_CATEGORIES = {"Reference", "Tanakh", "Mishnah", "Tosefta", "Liturgy"}
DICTIONARY_NAMES = ("Dictionary", "Jastrow")
MOST_LINES_OF_ONE_LAW = 12
NEARBY_PAGES = 2


def is_law(source, kind, category):
    if category in SKIPPED_CATEGORIES or any(name in source for name in DICTIONARY_NAMES):
        return False

    return kind in LAW_KINDS or category == LAW_CATEGORY


def laws_by_line(rows, texts):
    laws = defaultdict(set)

    for left, right, kind, left_book, _, left_category, right_category in rows:
        is_left_inside = left_book in texts
        inside, source, category = (left, right, right_category) if is_left_inside else (right, left, left_category)

        if not is_law(source, kind, category):
            continue

        lines, _ = parse(inside, texts)

        for line in lines or ():
            laws[line].add(source)

    line_counts = Counter(law for line_laws in laws.values() for law in line_laws)

    return {
        line: {law for law in line_laws if line_counts[law] <= MOST_LINES_OF_ONE_LAW}
        for line, line_laws in laws.items()
    }


def are_far_apart(first, second):
    return first[0] != second[0] or abs(first[1] - second[1]) > NEARBY_PAGES


def reference_of(line):
    title, page_index, segment_index = line

    return f"{title} {segment_key(page_index, segment_index)}"


def without_rejected(pairs, rejected):
    names = {frozenset(map(reference_of, pair)): pair for pair in pairs}
    unknown = [pair for pair in rejected if frozenset(pair) not in names]

    if unknown:
        sys.exit(f"rejected pairs that match no pair: {unknown}")

    rejected_names = set(map(frozenset, rejected))

    return [pair for name, pair in names.items() if name not in rejected_names]


def main(text_dir, outside_file, found_file, rejected_file, shown_file):
    laws = laws_by_line(json.loads(Path(outside_file).read_text()), load_texts(Path(text_dir)))
    sure = [
        tuple(map(tuple, row["pair"]))
        for row in json.loads(Path(found_file).read_text())
        if row["confidence"] >= SHOWN_CONFIDENCE
    ]
    supported = [
        (first, second)
        for first, second in sure
        if are_far_apart(first, second) and laws.get(first, set()) & laws.get(second, set())
    ]
    shown = without_rejected(supported, json.loads(Path(rejected_file).read_text()))

    Path(shown_file).write_text(json.dumps([[[first], [second]] for first, second in shown], ensure_ascii=False))
    print("sure", len(sure), "share a law", len(supported), "shown", len(shown))


if __name__ == "__main__":
    main(*sys.argv[1:])
