import numba
import numpy as np

SPELLING_MATCH = 0.85
MISMATCH_COST = 1.2
GAP_COST = 1.0
RAREST_KEPT = 3

ALIGNMENT_NAMES = ["local", "subsequence", "matched_words", "run_weight", "run_words"]
OVERLAP_NAMES = [
    "shared", "shared_words", "rarest", "second_rarest", "third_rarest",
    "query_weight", "candidate_weight", "query_words", "candidate_words",
]
COMPARED_COUNT = len(ALIGNMENT_NAMES) + len(OVERLAP_NAMES)


@numba.njit(cache=True)
def align(query, query_exact, candidate, candidate_exact, rarity):
    width = len(candidate) + 1
    local = np.zeros(width)
    subsequence = np.zeros(width)
    matched = np.zeros(width)
    run_weight = np.zeros(width)
    run_words = np.zeros(width)
    best_local = best_run_weight = best_run_words = 0.0

    for row in range(len(query)):
        diagonal_local = diagonal_subsequence = diagonal_matched = diagonal_run_weight = diagonal_run_words = 0.0

        for column in range(1, width):
            above_local, above_subsequence, above_matched = local[column], subsequence[column], matched[column]
            above_run_weight, above_run_words = run_weight[column], run_words[column]

            if query[row] == candidate[column - 1]:
                same_spelling = query_exact[row] == candidate_exact[column - 1]
                weight = rarity[query[row]] * (1.0 if same_spelling else SPELLING_MATCH)
                local[column] = diagonal_local + weight
                subsequence[column] = diagonal_subsequence + weight
                matched[column] = diagonal_matched + 1
                run_weight[column] = diagonal_run_weight + weight
                run_words[column] = diagonal_run_words + 1
            else:
                local[column] = diagonal_local - MISMATCH_COST
                subsequence[column] = matched[column] = run_weight[column] = run_words[column] = 0.0

            local[column] = max(local[column], local[column - 1] - GAP_COST, above_local - GAP_COST, 0.0)

            if subsequence[column - 1] > subsequence[column]:
                subsequence[column], matched[column] = subsequence[column - 1], matched[column - 1]

            if above_subsequence > subsequence[column]:
                subsequence[column], matched[column] = above_subsequence, above_matched

            best_local = max(best_local, local[column])
            best_run_weight = max(best_run_weight, run_weight[column])
            best_run_words = max(best_run_words, run_words[column])
            diagonal_local, diagonal_subsequence, diagonal_matched = above_local, above_subsequence, above_matched
            diagonal_run_weight, diagonal_run_words = above_run_weight, above_run_words

    return np.array([best_local, subsequence[-1], matched[-1], best_run_weight, best_run_words])


@numba.njit(cache=True)
def overlap(query, candidate, rarity):
    query_words, candidate_words = np.unique(query), np.unique(candidate)
    rarest = np.zeros(RAREST_KEPT)
    shared = shared_words = 0.0
    left = right = 0

    while left < len(query_words) and right < len(candidate_words):
        if query_words[left] < candidate_words[right]:
            left += 1
        elif query_words[left] > candidate_words[right]:
            right += 1
        else:
            weight = rarity[query_words[left]]
            shared += weight
            shared_words += 1

            if weight > rarest[0]:
                rarest[0] = weight
                rarest.sort()

            left += 1
            right += 1

    return np.array([
        shared, shared_words, rarest[2], rarest[1], rarest[0],
        rarity[query_words].sum(), rarity[candidate_words].sum(), len(query_words), len(candidate_words),
    ])


@numba.njit(cache=True)
def compare_with_all(query, query_exact, candidates, flat, flat_exact, starts, rarity):
    compared = np.zeros((len(candidates), COMPARED_COUNT), np.float32)

    for row in range(len(candidates)):
        low, high = starts[candidates[row]], starts[candidates[row] + 1]
        aligned = align(query, query_exact, flat[low:high], flat_exact[low:high], rarity)
        compared[row, :len(aligned)] = aligned
        compared[row, len(aligned):] = overlap(query, flat[low:high], rarity)

    return compared
