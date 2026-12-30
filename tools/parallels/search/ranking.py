import hashlib
from collections import defaultdict
from pathlib import Path

import lightgbm
import numpy as np

from features import ABSOLUTE_COLUMNS, FEATURE_NAMES, RANK_COLUMNS, compare_queries

FOLDS = 5
TREES = 350
SAMPLE_SEED = 1
SAMPLED_SHARE = 0.08
ALWAYS_KEPT_RANK = 40
SHARED_SETTINGS = dict(
    learning_rate=0.06, num_leaves=31, min_data_in_leaf=60, feature_fraction=0.6, bagging_fraction=0.7,
    bagging_freq=1, lambda_l2=5, num_threads=4, verbose=-1, seed=1,
)
RANKER_SETTINGS = dict(SHARED_SETTINGS, objective="lambdarank", lambdarank_truncation_level=20)
CONFIDENCE_SETTINGS = dict(SHARED_SETTINGS, objective="binary")
RANKER_FILE = "ranker.txt"
CONFIDENCE_FILE = "confidence.txt"


def partners_by_query(pairs):
    partners = defaultdict(set)

    for left, right in pairs:
        partners[left] |= set(right)
        partners[right] |= set(left)

    return dict(sorted(partners.items()))


def partners_by_segment(pairs):
    partners = defaultdict(set)

    for left, right in pairs:
        for segment in left:
            partners[segment] |= set(right)

        for segment in right:
            partners[segment] |= set(left)

    return partners


def marked_with_any_of(query, segment_partners):
    return list(set().union(*(segment_partners[segment] for segment in query)))


def groups_by_query(pairs):
    parents = {}

    def root_of(segment):
        parents.setdefault(segment, segment)

        while parents[segment] != segment:
            segment = parents[segment]

        return segment

    for left, right in pairs:
        for segment in left + right:
            parents[root_of(segment)] = root_of(left[0])

    return {side: root_of(side[0]) for pair in pairs for side in pair}


def folds_by_query(pairs):
    return {
        query: int(hashlib.sha256(f"fold{group}".encode()).hexdigest(), 16) % FOLDS
        for query, group in groups_by_query(pairs).items()
    }


def training_rows(search, pairs):
    partners = partners_by_query(pairs)
    segment_partners = partners_by_segment(pairs)
    sampler = np.random.default_rng(SAMPLE_SEED)
    features, labels, sizes = [], [], []

    for (candidates, compared), (query, known) in zip(compare_queries(search, list(partners)), partners.items()):
        marked = np.isin(candidates, list(known))
        overlapping = np.isin(candidates, marked_with_any_of(query, segment_partners)) & ~marked
        near = compared[:, RANK_COLUMNS].min(axis=1) <= np.log(ALWAYS_KEPT_RANK + 1)
        kept = (marked | near | (sampler.random(len(candidates)) < SAMPLED_SHARE)) & ~overlapping
        features.append(compared[kept])
        labels.append(marked[kept])
        sizes.append(int(kept.sum()))

    return list(partners), features, labels, sizes


def train_ranker(features, labels, sizes):
    usable = [position for position, marked in enumerate(labels) if marked.any()]
    data = lightgbm.Dataset(
        np.concatenate([features[position] for position in usable]),
        np.concatenate([labels[position] for position in usable]).astype(np.int8),
        group=[sizes[position] for position in usable],
        feature_name=FEATURE_NAMES,
    )

    return lightgbm.train(RANKER_SETTINGS, data, TREES)


def train_confidence(features, labels):
    data = lightgbm.Dataset(
        np.concatenate(features)[:, ABSOLUTE_COLUMNS],
        np.concatenate(labels).astype(np.int8),
        feature_name=[FEATURE_NAMES[column] for column in ABSOLUTE_COLUMNS],
    )

    return lightgbm.train(CONFIDENCE_SETTINGS, data, TREES)


def save_models(models_dir, ranker, confidence):
    folder = Path(models_dir)
    folder.mkdir(parents=True, exist_ok=True)
    ranker.save_model(folder / RANKER_FILE)
    confidence.save_model(folder / CONFIDENCE_FILE)


def load_model(models_dir, name):
    return lightgbm.Booster(model_file=str(Path(models_dir) / name))
