import json
import re
import sys
from collections import defaultdict
from pathlib import Path

TAG = re.compile(r"<[^>]+>")
LINE_BREAK = re.compile(r"<br\s*/?>")
SIDES = "ab"


def tractate_id(title):
    joined = title.replace(" ", "")

    return joined[0].lower() + joined[1:]


def segment_key(page_index, segment_index):
    daf, side = divmod(page_index, len(SIDES))

    return f"{daf + 1}{SIDES[side]}:{segment_index + 1}"


def daf_of(page_index):
    return page_index // len(SIDES) + 1


def plain_text(segment):
    return " ".join(TAG.sub("", LINE_BREAK.sub(" ", segment)).split())


def load_texts(text_dir):
    return {path.stem.replace("_", " "): json.loads(path.read_text())["text"] for path in text_dir.glob("*.json")}


def load_pairs(paths):
    raw_pairs = [pair for path in paths for pair in json.loads(path.read_text())]

    return [tuple(tuple(tuple(reference) for reference in side) for side in pair) for pair in raw_pairs]


def is_contained(inner, outer):
    return any(
        set(inner[0]) <= set(first) and set(inner[1]) <= set(second) for first, second in (outer, outer[::-1])
    )


def without_contained(pairs):
    pairs_by_reference = defaultdict(set)

    for pair in pairs:
        for reference in pair[0] + pair[1]:
            pairs_by_reference[reference].add(pair)

    return [
        pair
        for pair in pairs
        if not any(other != pair and is_contained(pair, other) for other in pairs_by_reference[pair[0][0]])
    ]


def keys(side):
    return [segment_key(page_index, segment_index) for _, page_index, segment_index in side]


def build(texts, pairs):
    segments = defaultdict(dict)
    links = defaultdict(list)
    dapim = defaultdict(set)

    for first, second in pairs:
        for here, there in ((first, second), (second, first)):
            title = here[0][0]
            links[title].append((here, there))

            for _, page_index, segment_index in here:
                text = plain_text(texts[title][page_index][segment_index])
                segments[title][(page_index, segment_index)] = text
                dapim[tractate_id(title)].add(daf_of(page_index))

    files = {
        tractate_id(title): {
            "segments": {segment_key(*place): segments[title][place] for place in sorted(segments[title])},
            "links": [
                {"here": keys(here), "there": {"tractate": tractate_id(there[0][0]), "segments": keys(there)}}
                for here, there in sorted(links[title], key=lambda link: (link[0][0], len(link[0]), link[1]))
            ],
        }
        for title in sorted(links)
    }

    return files, {tractate: sorted(numbers) for tractate, numbers in sorted(dapim.items())}


def write_json(path, content):
    path.write_text(json.dumps(content, ensure_ascii=False, separators=(",", ":")) + "\n")


def main(text_dir, output_dir, *pair_files):
    texts = load_texts(Path(text_dir))
    all_pairs = load_pairs([Path(path) for path in pair_files])
    pairs = without_contained(all_pairs)
    files, dapim = build(texts, pairs)

    for tractate, content in files.items():
        write_json(Path(output_dir) / "tractates" / f"{tractate}.json", content)

    write_json(Path(output_dir) / "dapimWith.json", dapim)
    print("pairs", len(all_pairs), "kept", len(pairs), "tractates", len(files), "dapim", sum(map(len, dapim.values())))


if __name__ == "__main__":
    main(*sys.argv[1:])
