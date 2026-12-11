"""Writes the sync client in src/skinpricer/_sync from the async one in src/skinpricer/_async.

Run `python scripts/unasync.py` after changing the async client, or with `--check` to
fail when the sync files are out of date.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

PACKAGE = Path(__file__).resolve().parent.parent / "src" / "skinpricer"
FILES = ("_http.py", "client.py", "mirror.py", "resources.py")

REPLACEMENTS = [
    (r"\basync def ", "def "),
    (r"\basync with ", "with "),
    (r"\basync for ", "for "),
    (r"\bawait ", ""),
    (r"\b__aenter__\b", "__enter__"),
    (r"\b__aexit__\b", "__exit__"),
    (r"\baclose\b", "close"),
    (r"\baread\b", "read"),
    (r"\baiter_raw\b", "iter_raw"),
    (r"\baiter_bytes\b", "iter_bytes"),
    (r"\bAsync([A-Z]\w*)", r"\1"),
]


def unasync(source: str, name: str) -> str:
    for pattern, replacement in REPLACEMENTS:
        source = re.sub(pattern, replacement, source)
    return f"# Generated from skinpricer/_async/{name} by scripts/unasync.py. Do not edit.\n{source}"


def main(check: bool) -> int:
    stale = []
    for name in FILES:
        expected = unasync((PACKAGE / "_async" / name).read_text(), name)
        target = PACKAGE / "_sync" / name
        if check:
            if not target.exists() or target.read_text() != expected:
                stale.append(name)
        else:
            target.write_text(expected)
    if stale:
        print(f"Out of date in _sync: {', '.join(stale)}. Run python scripts/unasync.py.", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main("--check" in sys.argv[1:]))
