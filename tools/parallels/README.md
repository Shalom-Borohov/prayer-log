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
