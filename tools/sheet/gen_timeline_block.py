"""Emit the Archive as a timeline: seventeen years read left to right.

The Cosmos answers 'what is there'. This answers 'how did it grow', which is
the one question the universe cannot be asked - and the only reason for the
archive to exist as a second page rather than a flattened copy of the first.

A year's WIDTH is its output, so 2022 is a vast room and 2013 a doorway, and
the shape of a working life is legible before a single title is read. The
twelve philagraphs with no year make a coda rather than being pushed into a
year they do not have.

The block carries its own renderer (timeline.css and timeline.js, inlined)
and depends on nothing else on the site.

    python3 tools/sheet/gen_timeline_block.py
    -> build/archive (timeline).html, ready to paste into the Archive page

Transport: a core/html block may hold no double quote anywhere, and an inline
script may hold no ampersand - WordPress rewrites both.
"""
import csv, json, os, re, sys, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CSV_PATH = os.path.join(ROOT, "artworks", "artworks.csv")
EXTRA_PATH = os.path.join(ROOT, "tools", "sheet", "project-extra.json")
SLUGS_PATH = os.path.join(ROOT, "artworks", "slugs.json")
OUT_DIR = os.path.join(ROOT, "build")

PROJECTS = {
    "philagraphic-art": "Philagraphic Art",
    "world-peace-day": "World Peace Day",
    "postmark-designs": "Postmark Designs",
    "hiroshima-survivor-trees": "Hiroshima's Trees",
    "stamp-out-war": "Stamp Out War",
    "postcards-to-the-front": "Postcards to the Front",
}
PROJECT_HREF = {k: "/archive/%s/" % k for k in PROJECTS}
SECTION_LABEL = {"drawing": "Drawing", "photography": "Photography",
                 "craft": "Craft", "fan-art": "Fan Art"}
SECTION_LABEL.update(PROJECTS)

WS = re.compile(r"\s+")
TAG = re.compile(r"<[^>]*>")
UPLOADS = re.compile(r"/wp-content/uploads/(.+)$")
SIZED = re.compile(r"-\d+x\d+(?=\.\w+$)")


def clean(v):
    s = TAG.sub("", str(v or ""))
    s = s.replace("&", " and ").replace('"', "").replace("<", "").replace(">", "")
    s = s.replace("~", "-").replace("|", "-").replace("^", "-")
    s = s.replace("`", "'").replace("'", "`").replace("’", "`")
    return WS.sub(" ", s).strip()


def upload_path(url):
    m = UPLOADS.search(url.split("?")[0])
    return SIZED.sub("", m.group(1)) if m else ""


def read_items():
    rows = list(csv.DictReader(open(CSV_PATH, encoding="utf-8-sig")))
    out, seen = [], set()
    for r in rows:
        p = upload_path(r["image"].strip())
        if not p or p in seen:
            continue
        seen.add(p)
        out.append({"t": r["title"].strip() or "Untitled", "m": r["meta"].strip(),
                    "y": r["year"].strip(), "s": r["section"].strip(),
                    "l": r["label"].strip(), "c": r["caption"].strip(), "p": p,
                    "alt": r["alt"].strip(),
                    "a": ""})
    import json
    if os.path.exists(EXTRA_PATH):
        for slug, lst in json.load(open(EXTRA_PATH, encoding="utf-8")).items():
            for it in lst:
                pp = SIZED.sub("", it["p"])
                if pp in seen:
                    continue
                seen.add(pp)
                out.append({"t": it.get("alt", "").strip() or "Untitled", "m": "",
                            "y": it.get("y", "").strip(), "s": slug, "l": "",
                            "c": "", "p": pp, "a": "", "alt": ""})
    return out


ORDER = ["n", "t", "m", "y", "s", "l", "p", "a", "c", "k"]


def slugify(v):
    s = re.sub("[\u2019'`]", "", v.replace("\u0153", "oe"))
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
    while len(s) > 60:                 # stop at a whole word
        s = s.rpartition("-")[0] or s[:60]
    return s


def assign_slugs(items):
    """Give every work the word that follows # in its address.

       The words live in artworks/slugs.json, keyed by the picture's upload
       path, and one that is there is never changed: correcting a title must
       not break a link somebody has already sent. A new work gets one from
       its title, or from its alt text when it has no title. To choose a
       nicer word, edit the file before the page is published."""
    known = {}
    if os.path.exists(SLUGS_PATH):
        known = json.load(open(SLUGS_PATH, encoding="utf-8"))
    used = set(known.values())
    if len(used) != len(known):
        sys.exit("!! two works share an address in artworks/slugs.json")
    for k in used:
        if slugify(k) != k:
            sys.exit("!! %r in artworks/slugs.json: use a-z, 0-9 and - only" % k)
    added = 0
    for it in items:
        if it["p"] not in known:
            base = slugify("" if it["t"] == "Untitled" else it["t"])
            base = base or slugify(it["alt"]) or it["s"]
            k, n = base, 2
            while k in used:
                k, n = "%s-%d" % (base, n), n + 1
            known[it["p"]] = k
            used.add(k)
            added += 1
        it["k"] = known[it["p"]]
    if added:
        with open(SLUGS_PATH, "w", encoding="utf-8") as fh:
            json.dump(known, fh, indent=1, ensure_ascii=False)
            fh.write("\n")
    return added


def aspects():
    """Measured image shapes, so a cell knows its width before the picture
       lands. Without it every cell is zero-wide until its image decodes and
       the whole ribbon reflows under the visitor."""
    import json
    f = os.path.join(ROOT, "artworks", "aspects.json")
    if not os.path.exists(f):
        return {}
    out = {}
    for url, a in json.load(open(f, encoding="utf-8")).items():
        m = UPLOADS.search(url.split("?")[0])
        if m:
            out[SIZED.sub("", m.group(1))] = a
    return out


def main():
    items = read_items()
    asp = aspects()
    missing = 0
    for it in items:
        a = asp.get(it["p"])
        if a:
            it["a"] = ("%.3f" % float(a))
        else:
            it["a"] = ""
            missing += 1
    # order: by year, undated last; within a year keep the catalogue order
    dated = [i for i in items if i["y"].isdigit()]
    undated = [i for i in items if not i["y"].isdigit()]
    dated.sort(key=lambda i: int(i["y"]))
    ordered = dated + undated
    for n, it in enumerate(ordered):
        it["n"] = "%03d" % (n + 1)
    added = assign_slugs(ordered)

    packed = "|".join("~".join(clean(it.get(k, "")) for k in ORDER) for it in ordered)
    secs = "^".join("%s:%s" % (clean(k), clean(v)) for k, v in SECTION_LABEL.items())
    projs = "^".join("%s:%s" % (clean(k), clean(PROJECT_HREF[k])) for k in PROJECTS)

    css = open(os.path.join(ROOT, "tools", "sheet", "timeline.css"), encoding="utf-8").read()
    js = open(os.path.join(ROOT, "tools", "sheet", "timeline.js"), encoding="utf-8").read()

    # wpautop turns a BLANK LINE inside an inline script into </p><p>, and the
    # script then dies on "Unexpected token <". It only does this when the
    # content is stored as classic rather than as a block - but a paste can
    # land either way, so the emitted script simply has no blank lines to find.
    js = "\n".join(l for l in js.split("\n") if l.strip())
    css = "\n".join(l for l in css.split("\n") if l.strip())

    # The wrapper is what makes WordPress store this as a core/html BLOCK.
    # Without it the paste becomes classic content, wpautop runs over it, and
    # the script is broken before it is ever read. The homepage file has
    # carried this wrapper all along; this one did not, and that was the bug.
    block = ("<!-- wp:html -->\n"
             "<div class='lsw-tl' id='lswtl' data-set='" + packed +
             "' data-sections='" + secs + "' data-projects='" + projs + "'>"
             "<style>" + css + "</style>"
             "<canvas class='tl-sky' id='tlsky' aria-hidden='true'></canvas>"
             "<div class='tl-head'>"
             "<h1>The <em>Archive</em></h1>"
             "<p class='tl-sub'>Everything, in the order it was made.</p>"
             "<div class='tl-tags' id='tltags'></div>"
             "</div>"
             "<div class='tl-stage' id='tlstage'>"
             "<div class='tl-rail' id='tlrail'><div class='tl-track' id='tltrack'></div></div>"
             "<button class='tl-arrow l' id='tlleft' type='button' aria-label='Earlier'>"
             "<span></span></button>"
             "<button class='tl-arrow r' id='tlright' type='button' aria-label='Later'>"
             "<span></span></button>"
             "<div class='tl-hint' id='tlhint'>Drag anywhere to travel the years"
             "<i></i>or scroll</div>"
             "</div>"
             "<div class='tl-lift' id='tllift' role='dialog' aria-modal='true'>"
             "<div class='tl-liftbg' id='tlliftbg'></div>"
             "<div class='tl-liftrow'>"
             "<div class='tl-liftside'>"
             "<div class='rg' id='tlrg'></div><b id='tlt'></b><span id='tlm'></span>"
             "<p id='tlc'></p>"
             "<div class='tl-ctl'><div class='tl-btns tl-steps'>"
             "<button class='tl-close' id='tlprev' type='button'>Previous</button>"
             "<button class='tl-close' id='tlnext' type='button'>Next</button>"
             "<em id='tlcount'></em></div>"
             "<div class='tl-btns'><button class='tl-close' id='tlx' type='button'>Close</button>"
             "<a id='tlgo' href='#'>See the project &rarr;</a></div></div>"
             "</div>"
             "<figure class='tl-liftfig'><img id='tlimg' alt=''></figure>"
             "</div></div>"
             "<ul class='tl-fallback'>" +
             "".join("<li><a href='/archive/#" + it["k"] + "'>" + clean(it["t"]).replace("`", "&#39;") +
                     "</a><span> " + (clean(it["y"]) or "undated") + "</span></li>"
                     for it in ordered) +
             "</ul>"
             "<script>" + js + "</script>"
             "</div>\n<!-- /wp:html -->")

    if '"' in block:
        print("!! a double quote leaked into the block"); return 1
    sc = block[block.index("<script>"):]
    if "&" in sc:
        print("!! an ampersand is inside the script"); return 1

    os.makedirs(OUT_DIR, exist_ok=True)
    open(os.path.join(OUT_DIR, "archive (timeline).html"), "w", encoding="utf-8").write(block)

    years = {}
    for it in dated:
        years[it["y"]] = years.get(it["y"], 0) + 1
    print("%d pieces, %d dated across %d years, %d undated"
          % (len(ordered), len(dated), len(years), len(undated)))
    for y in sorted(years):
        print("   %s  %s%d" % (y, "#" * years[y], years[y]))
    print("block %d bytes, no double quote, no ampersand in script" % len(block))
    print("%d addresses, %d new in artworks/slugs.json" % (len(ordered), added))
    print("aspect known for %d of %d; %d will size themselves on load"
          % (len(items) - missing, len(items), missing))
    return 0


if __name__ == "__main__":
    sys.exit(main())
