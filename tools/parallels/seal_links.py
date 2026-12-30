import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

LINK_KIND = "mesorat hashas"
SEAL_SALT = "talmud-parallels"
SEALED_PERCENT = 25
REFERENCE = re.compile(r"^(.+?) (\d+)([ab])(?::(\d+))?(?:-(?:(\d+)([ab]):)?(\d+))?$")


def page_index(daf, side):
    return (int(daf) - 1) * 2 + (side == "b")


def parse(reference, texts):
    found = REFERENCE.match(reference)

    if not found:
        return None, "unparsed"

    title, daf, side, first, last_daf, last_side, last = found.groups()

    if title not in texts:
        return None, "title"

    if first is None:
        return None, "whole page"

    pages = texts[title]
    start = page_index(daf, side)
    end = page_index(last_daf, last_side) if last_daf else start

    if end >= len(pages) or end < start:
        return None, "range"

    segments = []

    for page in range(start, end + 1):
        page_length = len(pages[page])
        first_index = int(first) - 1 if page == start else 0
        stop_index = min(int(last or first), page_length) if page == end else page_length
        segments += [(title, page, segment) for segment in range(first_index, stop_index)]

    return (segments, "ok") if segments else (None, "range")


def distinct_pairs(rows, texts):
    skipped = Counter()
    pairs = {}

    for left_reference, right_reference, kind, *_ in rows:
        if kind != LINK_KIND:
            continue

        left, left_status = parse(left_reference, texts)
        right, right_status = parse(right_reference, texts)

        if not left or not right:
            skipped[right_status if left else left_status] += 1
        elif set(left) & set(right):
            skipped["self"] += 1
        else:
            pairs[tuple(sorted([tuple(left), tuple(right)]))] = True

    return list(pairs), skipped


def groups_sharing_segments(pairs):
    parents = {}

    def root_of(segment):
        parents.setdefault(segment, segment)

        while parents[segment] != segment:
            parents[segment] = parents[parents[segment]]
            segment = parents[segment]

        return segment

    for left, right in pairs:
        first, *others = left + right

        for other in others:
            parents[root_of(other)] = root_of(first)

    groups = defaultdict(list)

    for pair in pairs:
        groups[root_of(pair[0][0])].append(pair)

    return list(groups.values())


def is_sealed(group):
    smallest = min(str(pair) for pair in group)
    digest = hashlib.sha256((SEAL_SALT + smallest).encode()).hexdigest()

    return int(digest, 16) % 100 < SEALED_PERCENT


def main(text_dir, links_file, working_file, sealed_file):
    texts = {path.stem.replace("_", " "): json.loads(path.read_text())["text"] for path in Path(text_dir).glob("*.json")}
    pairs, skipped = distinct_pairs(json.loads(Path(links_file).read_text()), texts)
    groups = groups_sharing_segments(pairs)
    working = [pair for group in groups if not is_sealed(group) for pair in group]
    sealed = [pair for group in groups if is_sealed(group) for pair in group]

    Path(working_file).write_text(json.dumps(working, ensure_ascii=False))
    Path(sealed_file).write_text(json.dumps(sealed, ensure_ascii=False))
    print("pairs", len(pairs), "skipped", dict(skipped), "working", len(working), "sealed", len(sealed))


if __name__ == "__main__":
    main(*sys.argv[1:])
