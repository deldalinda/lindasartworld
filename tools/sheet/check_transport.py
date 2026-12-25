"""Gate what is about to ship against what WordPress will do to it.

Learned the hard way, twice. The rules differ by destination:

  a core/html PAGE BLOCK  - no double quote anywhere
  an inline <script>      - no ampersand anywhere, in a template part too.
                            WordPress rewrites & into &#038; and the script then
                            fails to parse. < and > survive; & does not.

    python3 tools/sheet/check_transport.py

Run it before every build. It reads; it writes nothing.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
NAVPILL = os.path.join(ROOT, "tools", "sheet", "works-navpill.css")
TIMELINE = os.path.join(ROOT, "build", "archive (timeline).html")
COSMOS = os.path.join(ROOT, "cosmos", "cosmos.html")
HOMEPAGE = os.path.join(ROOT, "build", "homepage (Route C).html")


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def script_of(path):
    return "\n".join(re.findall(r"<script>(.*?)</script>", read(path), re.S))


def parse_error(code):
    """None when node parses it, else the first lines of what node said.

    A syntax error in the Cosmos takes the whole homepage down and shows
    nothing but a gate stuck at "Loading 0%". Counting braces is not enough:
    one unbalanced brace shipped that way. Parse it."""
    node = shutil.which("node")
    if not node:
        return ""
    fh = tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8")
    fh.write(code); fh.close()
    r = subprocess.run([node, "--check", fh.name], capture_output=True, text=True)
    os.unlink(fh.name)
    if r.returncode == 0:
        return None
    return " / ".join((r.stderr or "").strip().split("\n")[:3])


def main():
    bad, seen = [], []

    if os.path.exists(NAVPILL):
        pill = read(NAVPILL)
        if '"' in pill:
            bad.append("works-navpill.css has a double quote")
        if pill.count("{") != pill.count("}"):
            bad.append("works-navpill.css has unbalanced braces")
        # the template part restates the nav rules, so it has to be a
        # complete stylesheet on its own
        if "lah-navrow" not in pill:
            bad.append("works-navpill.css no longer styles .lah-navrow")
        seen.append("nav pill %d chars" % len(pill))

    if os.path.exists(TIMELINE):
        block = read(TIMELINE)
        if '"' in block:
            bad.append("the archive timeline block has a double quote")
        if "&" in script_of(TIMELINE):
            bad.append("the archive timeline block has an ampersand inside its script")
        seen.append("archive block %d chars" % len(block))

    # the Cosmos twice over: the source, and the page built from it, whose
    # script has been through slim.js and is the one that actually ships
    checked = True
    for path, name in ((COSMOS, "cosmos/cosmos.html"),
                       (HOMEPAGE, "build/homepage (Route C).html")):
        if not os.path.exists(path):
            continue
        code = script_of(path)
        for m in re.finditer(r".{0,50}&.{0,50}", code):
            bad.append("%s has an ampersand inside a script, which WordPress will"
                       " rewrite: ...%s..." % (name, m.group(0).strip()))
        err = parse_error(code)
        if err == "":
            checked = False
        elif err:
            bad.append("%s does not parse: %s" % (name, err))
        seen.append("%s script %d chars" % (name, len(code)))
    if not checked:
        print("   (node not found - the Cosmos was not syntax checked)")

    for line in bad:
        print("!!", line)
    if bad:
        return 1
    print("transport ok: " + ", ".join(seen))
    return 0


if __name__ == "__main__":
    sys.exit(main())
