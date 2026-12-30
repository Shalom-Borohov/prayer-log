import multiprocessing
from dataclasses import dataclass

import numpy as np

from alignment import ALIGNMENT_NAMES, OVERLAP_NAMES, compare_with_all
from corpus import Spelling
from scorers import build_scorers

CANDIDATES_PER_SCORER = 200
SHOWN_RESULTS = 10
QUERIES_PER_BATCH = 60
WORKERS = 4
FARTHEST_DISTANCE = 5000
EPSILON = 1e-6

SCORER_NAMES = ["exact", "skeleton", "skips", "letters", "context"]
RATIO_NAMES = [
    "local_by_length", "subsequence_by_length", "shared_by_length", "shared_of_query", "shared_of_candidate",
]
QUERY_RELATIVE_NAMES = ["local_of_best", "subsequence_of_best", "run_of_best"]
POSITION_NAMES = ["same_tractate", "same_page", "distance", "query_segments"]

ABSOLUTE_NAMES = SCORER_NAMES + ALIGNMENT_NAMES + OVERLAP_NAMES + RATIO_NAMES
FEATURE_NAMES = [
    *SCORER_NAMES,
    *(f"{name}_of_best" for name in SCORER_NAMES),
    *(f"{name}_of_last_shown" for name in SCORER_NAMES),
    *(f"{name}_rank" for name in SCORER_NAMES),
    *ALIGNMENT_NAMES,
    *OVERLAP_NAMES,
    *RATIO_NAMES,
    *QUERY_RELATIVE_NAMES,
    *POSITION_NAMES,
]
RANK_COLUMNS = [FEATURE_NAMES.index(f"{name}_rank") for name in SCORER_NAMES]
ABSOLUTE_COLUMNS = [FEATURE_NAMES.index(name) for name in ABSOLUTE_NAMES]


@dataclass(frozen=True)
class Encoded:
    flat: np.ndarray
    starts: np.ndarray
    rarity: np.ndarray

    def of(self, segments):
        return np.concatenate([self.flat[self.starts[segment]:self.starts[segment + 1]] for segment in segments])


def encode(documents):
    numbers = {}
    flat = np.array([numbers.setdefault(word, len(numbers)) for document in documents for word in document], np.int32)
    starts = np.cumsum([0] + [len(document) for document in documents])
    segments_with = np.zeros(len(numbers))

    for low, high in zip(starts, starts[1:]):
        segments_with[np.unique(flat[low:high])] += 1

    return Encoded(flat, starts, np.log((len(documents) + 1) / (segments_with + 1)).astype(np.float32))


class CandidateSearch:
    def __init__(self, corpus):
        spelling = Spelling(corpus.words)
        plain = [[spelling.plain(word) for word in segment] for segment in corpus.words]
        skeletons = [[spelling.skeleton(word) for word in segment] for segment in corpus.words]
        scorers = build_scorers(corpus.words, plain, skeletons)
        titles = [title for title, _, _ in corpus.references]
        pages = [(title, page) for title, page, _ in corpus.references]

        self.size = corpus.size
        self.scorers = [scorers[name] for name in SCORER_NAMES]
        self.transposed = [scorer.T.tocsr() for scorer in self.scorers]
        self.skeletons = encode(skeletons)
        self.exact = encode(corpus.words)
        self.title_numbers = np.unique(titles, return_inverse=True)[1]
        page_order = {page: number for number, page in enumerate(dict.fromkeys(pages))}
        self.page_numbers = np.array([page_order[page] for page in pages])

    def similarities(self, segments):
        return np.stack([
            (scorer[segments] @ transposed).toarray() for scorer, transposed in zip(self.scorers, self.transposed)
        ])

    def compare(self, query, similarity):
        similarity[:, list(query)] = -1
        leaders = np.argpartition(-similarity, CANDIDATES_PER_SCORER, axis=1)[:, :CANDIDATES_PER_SCORER]
        candidates = np.unique(leaders)
        candidates = candidates[similarity[:, candidates].max(axis=0) > 0]

        ordered = np.sort(similarity, axis=1)
        scores = similarity[:, candidates].T
        better = np.stack([
            self.size - np.searchsorted(row, column, side="right") for row, column in zip(ordered, scores.T)
        ], axis=1)

        compared = compare_with_all(
            self.skeletons.of(query), self.exact.of(query), candidates,
            self.skeletons.flat, self.exact.flat, self.skeletons.starts, self.skeletons.rarity,
        )

        columns = [
            scores,
            scores / (ordered[:, -1] + EPSILON),
            scores / (ordered[:, -SHOWN_RESULTS] + EPSILON),
            np.log(better + 1),
            compared,
            self.ratios(compared),
            self.positions(query, candidates),
        ]

        return candidates.astype(np.int32), np.concatenate(columns, axis=1).astype(np.float32)

    def ratios(self, compared):
        named = dict(zip(ALIGNMENT_NAMES + OVERLAP_NAMES, compared.T))
        length = np.sqrt(named["query_weight"] * named["candidate_weight"] + EPSILON)

        return np.stack([
            named["local"] / length,
            named["subsequence"] / length,
            named["shared"] / length,
            named["shared"] / (named["query_weight"] + EPSILON),
            named["shared"] / (named["candidate_weight"] + EPSILON),
            *(named[name] / (named[name].max() + EPSILON) for name in ("local", "subsequence", "run_weight")),
        ], axis=1)

    def positions(self, query, candidates):
        same_title = self.title_numbers[candidates] == self.title_numbers[query[0]]
        same_page = self.page_numbers[candidates] == self.page_numbers[query[0]]
        distance = np.minimum(np.abs(candidates - query[0]), FARTHEST_DISTANCE) * same_title

        return np.stack([same_title, same_page, distance, np.full(len(candidates), len(query))], axis=1)

    def compare_batch(self, queries):
        segments = sorted({segment for query in queries for segment in query})
        rows = {segment: row for row, segment in enumerate(segments)}
        similarities = self.similarities(segments)

        return [
            self.compare(query, similarities[:, [rows[segment] for segment in query]].max(axis=1))
            for query in queries
        ]


def compare_queries(search, queries):
    batches = [queries[low:low + QUERIES_PER_BATCH] for low in range(0, len(queries), QUERIES_PER_BATCH)]
    compile_before_forking(search, queries)

    with multiprocessing.get_context("fork").Pool(WORKERS, initializer=share_search, initargs=(search,)) as pool:
        for compared in pool.imap(compare_shared_batch, batches):
            yield from compared


def compile_before_forking(search, queries):
    search.compare_batch(queries[:1])


def share_search(search):
    global shared_search
    shared_search = search


def compare_shared_batch(queries):
    return shared_search.compare_batch(queries)
