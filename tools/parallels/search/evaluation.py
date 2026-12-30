from collections import defaultdict

import numpy as np

from confidence import SHOWN_CONFIDENCE
from corpus import longest_shared_run
from features import ABSOLUTE_COLUMNS, FEATURE_NAMES, compare_queries
from ranking import marked_with_any_of, partners_by_query, partners_by_segment

NOT_FOUND = 10**6
REWORDED_LONGEST_RUN = 5
REPORTED_RANKS = (1, 5, 10, 20, 50, 200)
BASELINE_COLUMN = FEATURE_NAMES.index("exact_rank")


def rank_partners(search, pairs, models_for):
    directions = defaultdict(list)

    for number, (left, right) in enumerate(pairs):
        directions[left].append((number, 0, right))
        directions[right].append((number, 1, left))

    ours = np.full((len(pairs), 2), NOT_FOUND)
    baseline = ours.copy()
    without_other_partners = ours.copy()
    confidences = np.zeros((len(pairs), 2))
    partners = partners_by_query(pairs)
    segment_partners = partners_by_segment(pairs)

    for query, (candidates, compared) in zip(partners, compare_queries(search, list(partners))):
        ranker, confidence = models_for(query)
        scores = ranker.predict(compared)
        trust = confidence.predict(compared[:, ABSOLUTE_COLUMNS])
        known = np.isin(candidates, marked_with_any_of(query, segment_partners))

        for number, way, partner in directions[query]:
            found = np.isin(candidates, partner)

            if not found.any():
                continue

            above = scores > scores[found].max()
            ours[number, way] = above.sum() + 1
            without_other_partners[number, way] = (above & ~known).sum() + 1
            confidences[number, way] = trust[found].max()
            baseline[number, way] = round(float(np.exp(compared[found, BASELINE_COLUMN].min())))

    ranks = {"baseline": baseline, "ours": ours, "ours, other marked partners set aside": without_other_partners}

    return ranks, confidences.max(axis=1)


def reworded_pairs(corpus, pairs):
    def words_of(side):
        return [word for segment in side for word in corpus.words[segment]]

    return np.array([
        longest_shared_run(words_of(left), words_of(right)) <= REWORDED_LONGEST_RUN for left, right in pairs
    ])


def print_totals(ranks_by_name, confidences, reworded):
    print(f"pairs {len(reworded)}, reworded {reworded.sum()}; share found, all / reworded")

    for name, ranks in ranks_by_name.items():
        shares = [
            f"top {limit}: {(ranks <= limit).mean():.4f} / {(ranks[reworded] <= limit).mean():.4f}"
            for limit in REPORTED_RANKS
        ]
        print(f"{name}:", ", ".join(shares))

    shown = confidences >= SHOWN_CONFIDENCE
    print(f"confident enough to show ({SHOWN_CONFIDENCE}): {shown.mean():.4f} / {shown[reworded].mean():.4f}")
