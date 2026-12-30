import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

SKIP_WINDOW = 5
LETTER_GROUP_SIZES = (3, 4)
MIN_SEGMENTS_WITH_TERM = 2


def word_pairs(words):
    return [f"{first} {second}" for first, second in zip(words, words[1:])]


def skip_pairs(words):
    return list({
        f"{first}~{second}"
        for position, first in enumerate(words)
        for second in words[position + 1:position + 1 + SKIP_WINDOW]
        if first != second
    })


def letter_groups(words):
    return [
        f"_{word}_"[start:start + size]
        for word in words
        for size in LETTER_GROUP_SIZES
        for start in range(len(word) + 3 - size)
    ]


def with_neighbours(segments):
    return [
        [word for near in segments[max(0, position - 1):position + 2] for word in near]
        for position in range(len(segments))
    ]


def term_weights(documents):
    vectorizer = TfidfVectorizer(
        analyzer=lambda document: document, sublinear_tf=True, min_df=MIN_SEGMENTS_WITH_TERM, dtype=np.float32
    )

    return vectorizer.fit_transform(documents).tocsr()


def build_scorers(words, plain, skeletons):
    context = with_neighbours(plain)

    return {
        "exact": term_weights([segment + word_pairs(segment) for segment in words]),
        "skeleton": term_weights([segment + word_pairs(segment) for segment in skeletons]),
        "skips": term_weights([segment + skip_pairs(segment) for segment in skeletons]),
        "letters": term_weights([letter_groups(segment) for segment in plain]),
        "context": term_weights([segment + word_pairs(segment) for segment in context]),
    }
