import json
import re
from collections import Counter
from dataclasses import dataclass
from difflib import SequenceMatcher
from functools import cache
from pathlib import Path

TAG = re.compile(r"<[^>]+>")
POINTING = re.compile(r"[\u0591-\u05c7]")
WORD = re.compile(r"[א-ת\"'״׳]+")
QUOTE_MARKS = re.compile(r"[\"'״׳]")
FINAL_LETTERS = str.maketrans("ךםןףץ", "כמנפצ")
PREFIX_LETTERS = "ודהשבלכמ"
MAX_PREFIXES = 3
MIN_PREFIXED_LENGTH = 4
MIN_STEM_COUNT = 3
MIN_STEM_SHARE = 0.3
PLURAL_ENDINGS = ("ימ", "ינ")
SILENT_ENDINGS = "הא"
MIN_PLURAL_LENGTH = 5
MIN_ALEF_ENDING_LENGTH = 4
MIN_SKELETON_LENGTH = 2


@dataclass(frozen=True)
class Corpus:
    references: list
    texts: list
    words: list

    @property
    def size(self):
        return len(self.references)


def words_of(text):
    bare = [QUOTE_MARKS.sub("", word) for word in WORD.findall(text)]

    return [word for word in bare if word]


def load_corpus(text_dir):
    references = []
    texts = []

    for path in sorted(Path(text_dir).glob("*.json")):
        title = path.stem.replace("_", " ")

        for page_index, page in enumerate(json.loads(path.read_text())["text"]):
            for segment_index, segment in enumerate(page):
                references.append((title, page_index, segment_index))
                texts.append(POINTING.sub("", TAG.sub("", segment)))

    return Corpus(references, texts, [words_of(text) for text in texts])


def load_pairs(pairs_file, corpus):
    positions = {reference: position for position, reference in enumerate(corpus.references)}

    return [
        tuple(tuple(positions[tuple(reference)] for reference in side) for side in pair)
        for pair in json.loads(Path(pairs_file).read_text())
    ]


def longest_shared_run(left, right):
    matcher = SequenceMatcher(None, left, right, autojunk=False)

    return matcher.find_longest_match(0, len(left), 0, len(right)).size


class Spelling:
    def __init__(self, segments):
        self.counts = Counter(word for segment in segments for word in segment)
        self.plain = cache(self.plain)
        self.skeleton = cache(self.skeleton)

    def without_prefixes(self, word):
        for _ in range(MAX_PREFIXES):
            stem = word[1:]
            stem_count = max(MIN_STEM_COUNT, self.counts[word] * MIN_STEM_SHARE)

            if len(word) < MIN_PREFIXED_LENGTH or word[0] not in PREFIX_LETTERS or self.counts[stem] < stem_count:
                break

            word = stem

        return word

    def plain(self, word):
        stem = self.without_prefixes(word).translate(FINAL_LETTERS)

        if len(stem) >= MIN_PLURAL_LENGTH and stem.endswith(PLURAL_ENDINGS):
            stem = stem[:-2] + "ינ"

        if len(stem) >= MIN_ALEF_ENDING_LENGTH and stem.endswith("א"):
            stem = stem[:-1] + "ה"

        return stem[0] + stem[1:].replace("יי", "י").replace("וו", "ו")

    def skeleton(self, word):
        plain = self.plain(word)
        consonants = plain[0] + plain[1:].replace("י", "").replace("ו", "")
        stem = consonants.rstrip(SILENT_ENDINGS)

        if len(stem) >= MIN_SKELETON_LENGTH:
            return stem

        return consonants if len(consonants) >= MIN_SKELETON_LENGTH else plain
