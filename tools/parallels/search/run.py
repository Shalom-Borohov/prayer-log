import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from corpus import Spelling, load_corpus, load_pairs
from evaluation import print_totals, rank_partners, reworded_pairs
from features import CandidateSearch
from new_parallels import find_confident_pairs, without_marked, write_found
from ranking import CONFIDENCE_FILE, FOLDS, RANKER_FILE, folds_by_query, load_model, save_models
from ranking import train_confidence, train_ranker, training_rows
from review import hebrew_titles, pick_pairs, print_answers, read_found, write_review


def cross_validate(options):
    corpus = load_corpus(options.text)
    pairs = load_pairs(options.pairs, corpus)
    search = CandidateSearch(corpus)
    folds = folds_by_query(pairs)
    queries, features, labels, sizes = training_rows(search, pairs)
    models = []

    for fold in range(FOLDS):
        kept = [position for position, query in enumerate(queries) if folds[query] != fold]
        rows = [[column[position] for position in kept] for column in (features, labels, sizes)]
        models.append((train_ranker(*rows), train_confidence(*rows[:2])))

    print_totals(*rank_partners(search, pairs, lambda query: models[folds[query]]), reworded_pairs(corpus, pairs))


def train(options):
    corpus = load_corpus(options.text)
    _, features, labels, sizes = training_rows(CandidateSearch(corpus), load_pairs(options.pairs, corpus))
    save_models(options.models, train_ranker(features, labels, sizes), train_confidence(features, labels))
    print("trained on", len(sizes), "passages")


def score_pairs(options):
    corpus = load_corpus(options.text)
    pairs = load_pairs(options.pairs, corpus)
    models = [load_model(options.models, name) for name in (RANKER_FILE, CONFIDENCE_FILE)]
    print_totals(*rank_partners(CandidateSearch(corpus), pairs, lambda _: models), reworded_pairs(corpus, pairs))


def find(options):
    corpus = load_corpus(options.text)
    marked = load_pairs(options.pairs, corpus) + load_pairs(options.sealed, corpus)
    confidence = load_model(options.models, CONFIDENCE_FILE)
    found = find_confident_pairs(corpus, CandidateSearch(corpus), confidence, float(options.lowest))
    unmarked = without_marked(found, marked)
    write_found(options.found, corpus, unmarked)
    print("found", len(found), "already marked", len(found) - len(unmarked), "new", len(unmarked))


def make_review(options):
    corpus = load_corpus(options.text)
    found = read_found(options.found, corpus)
    picked = pick_pairs(corpus, found, load_pairs(options.pairs, corpus))
    write_review(corpus, Spelling(corpus.words), hebrew_titles(options.text), picked, options.page, options.key)
    print("found pairs to pick from", len(found), "shown", len(picked))


def count_answers(options):
    print_answers(options.key, options.answers)


def read_options():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(required=True)

    for name, action, arguments in (
        ("cross-validate", cross_validate, ("text", "pairs")),
        ("train", train, ("text", "pairs", "models")),
        ("score-pairs", score_pairs, ("text", "pairs", "models")),
        ("find", find, ("text", "pairs", "sealed", "models", "lowest", "found")),
        ("make-review", make_review, ("text", "pairs", "found", "page", "key")),
        ("count-answers", count_answers, ("key", "answers")),
    ):
        command = commands.add_parser(name)
        command.set_defaults(action=action)

        for argument in arguments:
            command.add_argument(argument)

    return parser.parse_args()


if __name__ == "__main__":
    chosen = read_options()
    chosen.action(chosen)
