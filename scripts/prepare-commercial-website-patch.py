#!/usr/bin/env python3
"""Validate the review overlay and optionally generate a patch; never edits the target checkout."""
import argparse
import difflib
import hashlib
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("source", type=Path, help="Existing Ringee monorepo checkout")
parser.add_argument("--check", action="store_true", help="Only verify source and artifact hashes")
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
overlay = root / "docs/distribution/website"
manifest = json.loads((overlay / "manifest.json").read_text())
digest = lambda data: hashlib.sha256(data).hexdigest()
patch = []
for entry in manifest["files"]:
    relative = Path(entry["path"])
    if relative.is_absolute() or ".." in relative.parts:
        raise SystemExit("Invalid manifest path")
    target = args.source / relative
    artifact = overlay / entry["artifactPath"]
    new = artifact.read_bytes()
    old = target.read_bytes() if target.exists() else None
    if digest(new) != entry["sha256"]:
        raise SystemExit(f"Overlay drift: {relative}")
    if (None if old is None else digest(old)) != entry["originalSha256"]:
        raise SystemExit(f"Source drift: {relative}; review and regenerate before applying")
    old_lines = [] if old is None else old.decode().splitlines(keepends=True)
    new_lines = new.decode().splitlines(keepends=True)
    if old == new:
        continue
    patch.append(f"diff --git a/{relative.as_posix()} b/{relative.as_posix()}\n")
    if old is None:
        patch.append("new file mode 100644\n")
    patch.extend(difflib.unified_diff(
        old_lines, new_lines,
        fromfile="/dev/null" if old is None else "a/" + relative.as_posix(),
        tofile="b/" + relative.as_posix(), n=3,
    ))
if not args.check:
    (overlay / "ringee-website.patch").write_text("".join(patch))
print(f"Verified {len(manifest['files'])} overlay/source hashes. " +
      ("No files changed." if args.check else "Wrote review patch; target checkout unchanged."))
