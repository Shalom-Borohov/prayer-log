# Talmud parallels data

Builds the files in `src/data/parallels/` that the מקבילות sheet shows (spec decisions 126 to 128).

## Sources

- Text: the 37 Bavli tractates of Sefaria's export, "William Davidson Edition - Aramaic", one JSON file per tractate (`Bava_Kamma.json`), CC BY-NC.
- Links: the rows of Sefaria's `links` CSV files whose two sides are both Bavli and whose kind is `mesorat hashas`, CC BY.
- Both are from the export of 2026-12-01. They are kept outside the repo, in `~/Personal/talmud-parallels-data/`.

## Steps

```sh
DATA=~/Personal/talmud-parallels-data
python3 -I tools/parallels/seal_links.py $DATA/text $DATA/sealed/bavli_pairs.json $DATA/links/dev.json $DATA/sealed/hidden.json
python3 -I tools/parallels/build_app_data.py $DATA/text src/data/parallels $DATA/links/dev.json $DATA/sealed/hidden.json
python3 -I tools/parallels/verify_quotes.py $DATA/text src/data/parallels/tractates
```

1. `seal_links.py` turns the links into 12,505 distinct pairs and splits them in two: 9,646 working pairs and 2,859 sealed ones.
2. `build_app_data.py` writes one file per tractate and `dapimWith.json`, the dapim that have parallels. It drops a pair only when one other pair contains both its sides.
3. `verify_quotes.py` checks every shipped passage against the source, reading the HTML with its own parser. It fails on any difference.

## The sealed pairs

The sealed pairs are for one final test of our own search for parallels. Pairs that share a passage are kept on the same side of the split. Whoever builds that search must not read the sealed file, or `src/data/parallels/`, which contains the same pairs.

| File | SHA-256 |
|---|---|
| `links/dev.json` | `3bf1d9608c305d5f5e0b1a11114ecd7103845d51e6c4255c8223ae73c283f08b` |
| `sealed/hidden.json` | `c68d8e63533f4602ee3c38c4f1bb9f03101056e5a50be821f427befecffeb2d5` |

## Our own search

`search/` looks for parallels that nobody marked. Its finds are not in the app. Five simple scorers each propose 200 passages, a trained ranker orders them, and a second model says how sure it is that a pair is a parallel.

```sh
python3 -m venv ~/.venvs/parallels
~/.venvs/parallels/bin/pip install -r tools/parallels/search/requirements.txt
SEARCH="$HOME/.venvs/parallels/bin/python -I tools/parallels/search/run.py"
$SEARCH cross-validate $DATA/text $DATA/links/dev.json
$SEARCH train $DATA/text $DATA/links/dev.json $DATA/models
$SEARCH find $DATA/text $DATA/links/dev.json $DATA/sealed/hidden.json $DATA/models 0.1 $DATA/found/new.json
$SEARCH make-review $DATA/text $DATA/links/dev.json $DATA/found/new.json review.html $DATA/review/key.json
$SEARCH count-answers $DATA/review/key.json answers.txt
```

The dependency check in `ci.yml` lets one known LightGBM flaw through, `GHSA-fhjh-xqqj-cjf5`, because every version up to 4.7.0 has it and no fix is out. It takes a crafted model file to use it. The search loads only models that it trained itself, so never point it at a model from elsewhere. Remove the exception, and raise the version in `requirements.txt`, when LightGBM ships a fix.

`find` reads the sealed pairs only to leave them out of the new ones, and prints counts only.

### Results (2026-12-30)

The share of marked pairs whose partner is among the first 10 results, over both directions. "Reworded" pairs share at most 5 words in a row.

| | All | Reworded |
|---|---|---|
| Working pairs, exact words only | 84.5% | 59.9% |
| Working pairs, our search (5-fold cross-validation) | 88.1% | 69.5% |
| Sealed pairs, exact words only | 87.7% | 69.1% |
| **Sealed pairs, our search** | **91.8%** | **78.7%** |
| Target | 95% | 90% |

The sealed pairs were scored once, with `score-pairs`, after the code and the models were frozen. They are used up: a search improved after this needs new pairs for its final test. Two runs of the same code can differ by about 0.1 points, because the order in which small numbers are added changes from run to run.

### What would be shown

`SHOWN_CONFIDENCE` in `evaluation.py` is 0.7. At that level there are 1,809 new pairs, and the search is sure of 38.6% of the sealed pairs (9.8% of the reworded ones). In a sample of 24 of the new pairs, about 22 looked like real parallels, by Claude's reading and not a scholar's.

`make-review` builds a page of 100 pairs, 70 new and 30 marked, shuffled and not labelled, for a learned reader to judge. `count-answers` counts the answers for each kind. If the reader accepts fewer than 9 in 10 of the marked pairs, the check itself is unclear.

**For now (2026-12-30) the app shows only the marked parallels.** The sealed target was missed, and no learned reader has judged the new pairs. The reader's check was skipped.

### Support from Sefaria's other links

A law, commentary or later book that Sefaria links to both sides of a pair is evidence that doesn't depend on our search. The count below leaves out pairs within a daf of each other, sources that Sefaria files under Tanakh, Mishnah, Tosefta, liturgy or reference works, and sources linked to more than 12 lines of the Bavli.

| | Pairs | With a shared source |
|---|---|---|
| Marked (working pairs) | 9,615 | 39.0% |
| **New, 0.7 and up** | 1,636 | **44.9%** (734 pairs) |
| New, 0.5 to 0.7 | 3,626 | 34.7% |
| New, 0.3 to 0.5 | 6,682 | 23.0% |
| New, 0.1 to 0.3 | 21,543 | 14.2% |
| New, 0.7 and up, partners shuffled | 1,808 | 0.1% |

A shared source can mean the same subject and not the same teaching, so it supports a pair without proving it. In a sample of 20 of the 734, 19 were the same teaching and one was only a fragment, again by Claude's reading. A pair without a shared source isn't wrong: most marked pairs have none either.

The new pairs can be reconsidered in two ways: the owner accepts this support in place of a reader, for the pairs that have it, or a reader judges the page and accepts at least 9 in 10. The count was a one-off, and its scripts are in the data folder (`scripts/fetch_outside.py`, `outside.py`, `strict.py`).
