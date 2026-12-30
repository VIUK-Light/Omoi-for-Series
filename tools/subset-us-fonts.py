"""Rebuild the bundled OFL fonts from verified upstream TTFs.

Usage: python tools/subset-us-fonts.py /directory/containing/upstream/fonts
Home page only: python tools/subset-us-fonts.py --home-only
Build-only dependencies: fonttools[woff], brotli. No font service is used at runtime.
"""
from pathlib import Path
import hashlib
import sys
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
UPSTREAM = {
    "Regular": "258d7156c165f2ff774b6efee637c22c3b950de0d8a10e501137061bc8085d01",
    "Bold": "30eba52fc837e8b62c97d4b82e6706583149fb7294e3712dd71a655eaea80a90",
}


def site_characters():
    # Include nested question, follow-up and display-copy data, plus messages
    # sent by the Live worker. Keep tools, tests and documentation out.
    files = list(ROOT.glob("*.html"))
    for directory in ("shared", "print", "us", "online", "couples", "adults", "self-care", "teens", "family", "friends", "src"):
        files.extend(path for path in (ROOT / directory).rglob("*")
                     if path.suffix in {".html", ".js", ".mjs", ".css", ".json"})
    characters = set()
    for path in files:
        characters.update(path.read_text(encoding="utf-8"))
    return {ord(char) for char in characters if ord(char) >= 0x20}


def save_subset(path, output, family, weight, characters, extra=()):
    font = TTFont(path, recalcTimestamp=False)
    options = subset.Options()
    options.name_IDs = ["*"]
    options.name_legacy = True
    options.layout_features = ["*"]
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=characters.union(extra))
    subsetter.subset(font)
    # Rename the modified font while retaining copyright and license names.
    postscript = f"{family.replace(' ', '')}-{weight}"
    names = {1: family, 2: weight, 3: postscript, 4: f"{family} {weight}",
             6: postscript, 16: family, 17: weight}
    for record in list(font["name"].names):
        if record.nameID in names:
            font["name"].setName(names[record.nameID], record.nameID,
                                 record.platformID, record.platEncID, record.langID)
    font.flavor = "woff2"
    font.save(output)
    with TTFont(output) as generated:
        missing = characters.difference(generated.getBestCmap())
    print(f"{output.relative_to(ROOT)}: {output.stat().st_size:,} bytes, "
          f"coverage {len(characters) - len(missing)}/{len(characters)}")
    if missing:
        print("OS font fallback:", " ".join(f"U+{code:04X}" for code in sorted(missing)))


def home_fonts():
    # The hub only needs the welcome example, headings, wordmark and footer.
    # Subset the checked-in fonts so copy changes need no upstream download.
    files = ("index.html", "shared/welcome.js", "shared/question-card.mjs")
    codepoints = set(range(0x20, 0x7f))
    for file in files:
        codepoints.update(ord(c) for c in (ROOT / file).read_text(encoding="utf-8") if ord(c) >= 0x20)
    for weight in UPSTREAM:
        path = ROOT / "us/fonts" / f"omoi-us-ui-{weight.lower()}.woff2"
        output = path.with_name(f"omoi-home-ui-{weight.lower()}.woff2")
        save_subset(path, output, "Omoi Home UI", weight, codepoints)


def main():
    if sys.argv[1:] == ["--home-only"]:
        home_fonts()
        return
    source = Path(sys.argv[1])
    destination = ROOT / "us/fonts"
    destination.mkdir(exist_ok=True)
    characters = site_characters()
    extra = set()
    for start, end in [(0x20, 0x7E), (0x3000, 0x30FF), (0xFF00, 0xFFEF)]:
        extra.update(range(start, end + 1))
    for weight, expected in UPSTREAM.items():
        path = source / f"BIZUDPGothic-{weight}.ttf"
        if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise ValueError(f"Upstream fingerprint mismatch: {path.name}")
        output = destination / f"omoi-us-ui-{weight.lower()}.woff2"
        save_subset(path, output, "Omoi Us UI", weight, characters, extra)
    home_fonts()
    license_text = (source / "OFL.txt").read_text()
    (destination / "OFL.txt").write_text("\n".join(line.rstrip() for line in license_text.splitlines()) + "\n")


if __name__ == "__main__":
    main()
