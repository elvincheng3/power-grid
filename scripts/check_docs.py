"""Check local Markdown links and fenced blocks using only the standard library."""

from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parents[1]
LINK = re.compile(r"\]\(([^)]+)\)")
FENCE = re.compile(r"^\s*(`{3,}|~{3,})(.*)$")


def check(path: Path) -> list[str]:
    errors = []
    fence = None
    for line_number, line in enumerate(path.read_text().splitlines(), 1):
        marker = FENCE.match(line)
        if marker:
            token, suffix = marker.groups()
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence) and not suffix.strip():
                fence = None
            continue
        if fence is not None:
            continue
        for target in LINK.findall(line):
            target = target.strip().removeprefix("<").removesuffix(">")
            url = urlsplit(target)
            if url.scheme or url.netloc or not url.path:
                continue
            destination = (path.parent / unquote(url.path)).resolve()
            if not destination.is_relative_to(ROOT) or not destination.exists():
                errors.append(f"{path.relative_to(ROOT)}:{line_number}: invalid local link: {target}")
    if fence is not None:
        errors.append(f"{path.relative_to(ROOT)}: unclosed code fence")
    return errors


def main() -> int:
    paths = sorted(ROOT.glob("*.md"))
    paths += sorted((ROOT / "docs").rglob("*.md"))
    paths += sorted((ROOT / ".github").rglob("*.md"))
    errors = [error for path in paths for error in check(path)]
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1
    print(f"Checked local links and code fences in {len(paths)} Markdown files.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
