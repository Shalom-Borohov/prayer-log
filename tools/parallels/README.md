# Talmud parallels data

Builds the files in `src/data/parallels/` that the מקבילות sheet shows (spec decisions 126 to 128).

## Sources

- Text: the 37 Bavli tractates of Sefaria's export, "William Davidson Edition - Aramaic", one JSON file per tractate (`Bava_Kamma.json`), CC BY-NC.
- Links: the rows of Sefaria's `links` CSV files whose two sides are both Bavli and whose kind is `mesorat hashas`, CC BY.
- Outside links: the rows of the same CSV files with one side in the Bavli and the other in another book, in `links/outside.json`, CC BY. The script that downloads them is `scripts/fetch_outside.py` in the data folder.
- All are from the export of 2026-12-01. They are kept outside the repo, in `~/Personal/talmud-parallels-data/`.

## Steps

```sh
DATA=~/Personal/talmud-parallels-data
python3 -I tools/parallels/seal_links.py $DATA/text $DATA/sealed/bavli_pairs.json $DATA/links/dev.json $DATA/sealed/hidden.json
python3 -I tools/parallels/select_found.py $DATA/text $DATA/links/outside.json $DATA/found/new.json tools/parallels/rejected_pairs.json $DATA/found/shown.json
python3 -I tools/parallels/build_app_data.py $DATA/text src/data/parallels $DATA/found/shown.json $DATA/links/dev.json $DATA/sealed/hidden.json
python3 -I tools/parallels/verify_quotes.py $DATA/text src/data/parallels/tractates
```

1. `seal_links.py` turns the links into 12,505 distinct pairs and splits them in two: 9,646 working pairs and 2,859 sealed ones.
2. `select_found.py` picks the pairs of our own search that the app shows, 427 of them (see "What is shown").
3. `build_app_data.py` writes one file per tractate and `dapimWith.json`, the dapim that have parallels. It drops a marked pair only when one other marked pair contains both its sides. The found pairs get `"isFound": true`.
4. `verify_quotes.py` checks every shipped passage against the source, reading the HTML with its own parser. It fails on any difference.

## The sealed pairs

The sealed pairs are for one final test of our own search for parallels. Pairs that share a passage are kept on the same side of the split. Whoever builds that search must not read the sealed file, or `src/data/parallels/`, which contains the same pairs.

| File | SHA-256 |
|---|---|
| `links/dev.json` | `3bf1d9608c305d5f5e0b1a11114ecd7103845d51e6c4255c8223ae73c283f08b` |
| `sealed/hidden.json` | `c68d8e63533f4602ee3c38c4f1bb9f03101056e5a50be821f427befecffeb2d5` |

The inputs of `select_found.py`:

| File | SHA-256 |
|---|---|
| `links/outside.json` | `0966a14d8f70b9576c1f1dfd5623890310bd975c4a25cea82477b8385bee2844` |
| `found/new.json` | `cb3cfc6db0578c370447369d7838313e12c35a70e8f719bf007778d2b19030be` |

## Our own search

`search/` looks for parallels that aren't among the marked pairs. The app shows only the finds that share a halachic source (see "What is shown"). Five simple scorers each propose 200 passages, a trained ranker orders them, and a second model says how sure it is that a pair is a parallel.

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

### How sure it is

`SHOWN_CONFIDENCE` in `confidence.py` is 0.7. At that level there are 1,809 new pairs, and the search is sure of 38.6% of the sealed pairs (9.8% of the reworded ones). In a sample of 24 of the new pairs, about 22 looked like real parallels, by Claude's reading and not a scholar's.

"New" means not among the 12,505 marked pairs. Those leave out 414 מסורת הש״ס references to a whole page, which name no passage, and 14 of the 1,809 match one of them (4 of the pairs in the app).

`make-review` builds a page of 100 pairs, 70 new and 30 marked, shuffled and not labelled, for a learned reader to judge. `count-answers` counts the answers for each kind. If the reader accepts fewer than 9 in 10 of the marked pairs, the check itself is unclear.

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

### What is shown

The sealed target was missed and no learned reader has judged the new pairs, so the search's confidence alone doesn't let a pair in. The owner accepted a shared halachic source in its place (2026-12-30), after two samples that Claude read, and not a scholar:

| Pairs at 0.7 and up that share | Pairs | Same teaching, in a sample of 40 |
|---|---|---|
| **a halachic source** | 431 | 38 |
| only another source, such as a commentary on the Talmud | 303 | 34 or 35 |

Only the first group is in the app. `select_found.py` has the exact rule: at least 0.7 sure, in different tractates or more than 2 עמודים apart, and one halachic source linked to both passages and to at most 12 lines of the Bavli. A halachic source is anything that Sefaria files under Halakhah or links as `ein mishpat`, commentaries on the codes included. 82 of the pairs share only such a commentary, and in a sample of 30 of them 29 were the same teaching. The other one is now rejected.

`rejected_pairs.json` holds the pairs that were read and turned down, 4 so far. A pair is rejected when its passages share only speakers' names, a verse or a standard phrase, or teach two different things in the same form. To remove a wrong pair, add it there, run steps 2 to 4 again, update the counts here, in spec decision 128 and in `test/unit/parallels-data.test.ts`, and ship the data. The script fails on an entry that matches no pair.
