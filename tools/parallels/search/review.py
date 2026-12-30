import hashlib
import json
import random
import sys
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from itertools import groupby
from pathlib import Path

from confidence import SHOWN_CONFIDENCE
from corpus import words_of
from new_parallels import MIN_PASSAGE_WORDS

TEMPLATE = Path(__file__).with_name("review_page.html")
REVIEW_NAME_LENGTH = 8
REVIEW_SEED = 20261230
FOUND_COUNT = 70
MARKED_COUNT = 30
SIDES = "אב"
GEMATRIYA = [
    (400, "ת"), (300, "ש"), (200, "ר"), (100, "ק"), (90, "צ"), (80, "פ"), (70, "ע"), (60, "ס"), (50, "נ"),
    (40, "מ"), (30, "ל"), (20, "כ"), (10, "י"), (9, "ט"), (8, "ח"), (7, "ז"), (6, "ו"), (5, "ה"), (4, "ד"),
    (3, "ג"), (2, "ב"), (1, "א"),
]
HOLY_NAME_NUMBERS = {"יה": "טו", "יו": "טז"}


def hebrew_number(number):
    letters = ""

    for amount, letter in GEMATRIYA:
        while number >= amount:
            letters += letter
            number -= amount

    return letters[:-2] + HOLY_NAME_NUMBERS.get(letters[-2:], letters[-2:])


def hebrew_titles(text_dir):
    return {path.stem.replace("_", " "): json.loads(path.read_text())["heTitle"] for path in Path(text_dir).glob("*.json")}


def reference_label(titles, reference):
    title, page_index, _ = reference
    daf, side = divmod(page_index, len(SIDES))

    return f"{titles[title]} {hebrew_number(daf + 1)} ע״{SIDES[side]}"


def comparable(token, spelling):
    return "".join(spelling.plain(word) for word in words_of(token))


def shared_parts(spelling, left_text, right_text):
    token_lists = [text.split() for text in (left_text, right_text)]
    forms = [[comparable(token, spelling) for token in tokens] for tokens in token_lists]
    shared = [set(), set()]

    for block in SequenceMatcher(None, *forms, autojunk=False).get_matching_blocks():
        shared[0] |= set(range(block.a, block.a + block.size))
        shared[1] |= set(range(block.b, block.b + block.size))

    return [
        [
            [" ".join(tokens[position] for position in positions), is_shared]
            for is_shared, positions in (
                (key, list(group)) for key, group in groupby(range(len(tokens)), key=lambda place: place in marked)
            )
        ]
        for tokens, marked in zip(token_lists, shared)
    ]


def read_found(path, corpus):
    positions = {reference: position for position, reference in enumerate(corpus.references)}

    return [
        tuple(positions[tuple(reference)] for reference in row["pair"])
        for row in json.loads(Path(path).read_text())
        if row["confidence"] >= SHOWN_CONFIDENCE
    ]


def pick_pairs(corpus, found, marked_pairs):
    picker = random.Random(REVIEW_SEED)
    single = [
        (left[0], right[0])
        for left, right in marked_pairs
        if len(left) == len(right) == 1
        and min(len(corpus.words[left[0]]), len(corpus.words[right[0]])) >= MIN_PASSAGE_WORDS
    ]
    picked = [("found", pair) for pair in picker.sample(sorted(found), FOUND_COUNT)]
    picked += [("marked", pair) for pair in picker.sample(single, MARKED_COUNT)]
    picker.shuffle(picked)

    return [(source, tuple(picker.sample(pair, len(pair)))) for source, pair in picked]


def write_review(corpus, spelling, titles, picked, page_file, key_file):
    shown = []
    key = {}

    for number, (source, pair) in enumerate(picked, start=1):
        references = [corpus.references[segment] for segment in pair]
        parts = shared_parts(spelling, *(corpus.texts[segment] for segment in pair))
        shown.append({
            "id": str(number),
            "sides": [
                {"ref": reference_label(titles, reference), "parts": side} for reference, side in zip(references, parts)
            ],
        })
        key[str(number)] = {"source": source, "pair": references}

    data = json.dumps(shown, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    review_name = hashlib.sha256(data.encode()).hexdigest()[:REVIEW_NAME_LENGTH]
    page = TEMPLATE.read_text().replace("__PAIRS__", data).replace("__REVIEW__", review_name)
    Path(page_file).write_text(page)
    Path(key_file).write_text(json.dumps({"review": review_name, "pairs": key}, ensure_ascii=False, indent=1))


def print_answers(key_file, answers_file):
    saved = json.loads(Path(key_file).read_text())
    key = saved["pairs"]
    text = Path(answers_file).read_text()

    if saved["review"] not in text:
        sys.exit(f"these answers are not for review {saved['review']}")

    rows = [line.split() for line in text.splitlines()]
    answers = {row[0]: row[1] for row in rows if len(row) == 2 and row[0] in key}
    by_source = defaultdict(Counter)

    for number, answer in answers.items():
        by_source[key[number]["source"]][answer] += 1

    for source, counts in sorted(by_source.items()):
        print(source, "answered", counts.total(), dict(counts))
