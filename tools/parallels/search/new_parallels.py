import json
from pathlib import Path

from features import ABSOLUTE_COLUMNS, compare_queries
from ranking import partners_by_segment

MIN_PASSAGE_WORDS = 4
NEIGHBOUR_PAGES = 1
CONFIDENCE_DIGITS = 4


def are_neighbours(corpus, first, second):
    first_title, first_page, _ = corpus.references[first]
    second_title, second_page, _ = corpus.references[second]

    return first_title == second_title and abs(first_page - second_page) <= NEIGHBOUR_PAGES


def find_confident_pairs(corpus, search, confidence, lowest):
    long_enough = {segment for segment, words in enumerate(corpus.words) if len(words) >= MIN_PASSAGE_WORDS}
    queries = [(segment,) for segment in sorted(long_enough)]
    found = {}

    for (segment,), (candidates, compared) in zip(queries, compare_queries(search, queries)):
        scores = confidence.predict(compared[:, ABSOLUTE_COLUMNS])

        for candidate, score in zip(candidates[scores >= lowest].tolist(), scores[scores >= lowest].tolist()):
            if candidate in long_enough and not are_neighbours(corpus, segment, candidate):
                pair = (min(segment, candidate), max(segment, candidate))
                found[pair] = max(score, found.get(pair, 0))

    return found


def without_marked(found, marked_pairs):
    marked = partners_by_segment(marked_pairs)

    return {pair: score for pair, score in found.items() if pair[1] not in marked[pair[0]]}


def write_found(path, corpus, found):
    ordered = sorted(found.items(), key=lambda item: -item[1])
    rows = [
        {"confidence": round(score, CONFIDENCE_DIGITS), "pair": [corpus.references[segment] for segment in pair]}
        for pair, score in ordered
    ]
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    Path(path).write_text(json.dumps(rows, ensure_ascii=False))
