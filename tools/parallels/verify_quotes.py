import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

SEGMENT = re.compile(r"(\d+)([ab]):(\d+)")


class TextOnly(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_starttag(self, tag, attributes):
        if tag == "br":
            self.parts.append(" ")

    def handle_data(self, data):
        self.parts.append(data)


def source_text(html):
    parser = TextOnly()
    parser.feed(html)
    parser.close()

    return " ".join("".join(parser.parts).split())


def source_segment(pages, segment):
    daf, side, number = SEGMENT.fullmatch(segment).groups()

    return pages[(int(daf) - 1) * 2 + "ab".index(side)][int(number) - 1]


def main(text_dir, tractates_dir):
    sources = {
        path.stem.replace("_", "").lower(): json.loads(path.read_text())["text"] for path in Path(text_dir).glob("*.json")
    }
    checked = 0
    different = 0

    for path in sorted(Path(tractates_dir).glob("*.json")):
        pages = sources[path.stem.lower()]

        for segment, text in json.loads(path.read_text())["segments"].items():
            checked += 1
            different += source_text(source_segment(pages, segment)) != text

    print("checked", checked, "different", different)

    if different or not checked:
        sys.exit(1)


if __name__ == "__main__":
    main(*sys.argv[1:])
