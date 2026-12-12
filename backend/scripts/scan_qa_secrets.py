"""Scan Sprint 4 QA inputs and report only locations and rule names."""

import argparse
import os
import re
import subprocess
from pathlib import Path

RULES = {
    "google-api-key": r"\bAIza[A-Za-z0-9_-]{35}\b",
    "github-token": r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b",
    "aws-access-key": r"\b(?:AKIA|ASIA)[A-Z0-9]{16}\b",
    "private-key": r"-----BEGIN (?:[A-Z0-9]+ )?PRIVATE KEY-----",
    "bearer-token": r"(?i)\bBearer [A-Za-z0-9_.~+/=-]{20,}",
    "url-credentials": r"(?i)\b(?:https?|postgres(?:ql)?|mysql|redis)://[^\s/@:]+:[^\s/@]+@",
}
ASSIGNMENT = re.compile(
    r"""(?i)\b[A-Z_0-9]*(?:API_KEY|TOKEN|PASSWORD|CLIENT_SECRET)["']?\s*[:=]\s*"""
    r"""["']?([a-z0-9_.@~+/=-]{10,})(?=["'\s,;#]|$)"""
)
PLACEHOLDER = re.compile(
    r"(?:your|replace|example|dummy|mock|fixture|fake|test|redacted|placeholder)[-_.]", re.IGNORECASE
)


def source_paths(repo: Path):
    names = subprocess.check_output(
        ["git", "ls-files", "-z", "--cached", "--others", "--exclude-standard"], cwd=repo
    )
    for name in dict.fromkeys(os.fsdecode(entry) for entry in names.split(b"\0") if entry):
        if name == "AGENTS.md" or name.startswith("docs/agent/"):
            continue
        yield repo / name


def scan(paths, *, label, canaries):
    scanned = skipped = 0
    findings = set()
    for path in paths:
        if not path.is_file():
            continue
        if label == "source" and (
            path.name == ".env"
            or (path.name.startswith(".env.") and path.name != ".env.example")
            or path.suffix in {".key", ".pem"}
        ):
            findings.add((str(path), 1, "sensitive-config"))
        raw = path.read_bytes()
        try:
            content = raw.decode(
                "utf-16" if raw.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig"
            )
        except UnicodeError:
            skipped += 1
            continue
        if "\0" in content:
            skipped += 1
            continue
        scanned += 1
        for number, line in enumerate(content.splitlines(), 1):
            for rule, pattern in RULES.items():
                if re.search(pattern, line):
                    findings.add((str(path), number, rule))
            for match in ASSIGNMENT.finditer(line):
                value = match[1]
                if not PLACEHOLDER.match(value) and not value.startswith("process.env."):
                    findings.add((str(path), number, "literal-credential"))
            for name, marker in canaries.items():
                if marker in line:
                    findings.add((str(path), number, f"qa-canary/{name}"))
    print(f"{label}: {scanned} text files, {skipped} non-text files, {len(findings)} findings")
    for path, number, rule in sorted(findings):
        print(f"{path}:{number}: {rule}")
    return len(findings), scanned


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path)
    parser.add_argument("--bundle", type=Path)
    parser.add_argument("--log", action="append", type=Path, default=[])
    parser.add_argument("--canary-env", action="append", default=[])
    args = parser.parse_args()
    if not (args.repo or args.bundle or args.log):
        parser.error("Specify at least one scan scope.")
    if args.bundle and not args.bundle.is_dir():
        parser.error(f"Bundle path is not a directory: {args.bundle}")
    for path in args.log:
        if not path.is_file():
            parser.error(f"Log path is not a file: {path}")
    canaries = {}
    for name in args.canary_env:
        if not os.environ.get(name):
            parser.error(f"Missing QA canary environment variable: {name}")
        canaries[name] = os.environ[name]

    scopes = []
    if args.repo:
        scopes.append(("source", source_paths(args.repo.resolve())))
    if args.bundle:
        scopes.append(("bundle", sorted(args.bundle.resolve().rglob("*"))))
    if args.log:
        scopes.append(("runtime", [path.resolve() for path in args.log]))
    failed = False
    for label, paths in scopes:
        count, scanned = scan(paths, label=label, canaries=canaries)
        failed |= count > 0 or scanned == 0
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
