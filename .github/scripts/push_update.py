#!/usr/bin/env python3
"""Persist one generated update; never replay its producer or force-push.

Only the selected writer's paths can enter its commit/recovery patch. Tests use
local bare repositories and a fake npm executable; no GitHub credentials needed.
"""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import time


GENERATED = {
    "databank/data/summaries.json", "databank/data/questions.json",
    "databank/data/terms.json", "databank/data/topics.json",
}


def allowed(kind, path):
    if kind == "sns":
        return path == "databank/data/sns-posted.json"
    if kind == "art":
        return path.startswith("databank/data/sns-art/")
    return path in GENERATED | {
        "databank/data/episodes.json", "databank/data/note_paid.json",
    } or path.startswith((
        "databank/data/transcripts/", "databank/data/transcripts_pody/",
        "databank/inbox/",
    ))


class Update:
    def __init__(self, args):
        self.args = args
        self.root = Path(self.git("rev-parse", "--show-toplevel").stdout.strip())
        os.chdir(self.root)
        self.base = self.git("rev-parse", "HEAD").stdout.strip()
        self.recovery = Path(os.environ.get("RUNNER_TEMP", "/tmp")) / "autoupdate-recovery"
        self.recovery.mkdir(parents=True, exist_ok=True)

    @staticmethod
    def git(*args, check=True):
        return subprocess.run(["git", *args], text=True, encoding="utf-8",
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=check)

    def changed(self):
        paths = set()
        for args in (("diff", "--name-only", "-z", "HEAD"),
                     ("ls-files", "--others", "--exclude-standard", "-z")):
            paths.update(p for p in self.git(*args).stdout.split("\0") if p)
        unexpected = sorted(p for p in paths if not allowed(self.args.kind, p))
        if unexpected:
            raise RuntimeError("Unexpected modified paths (nothing staged): " + ", ".join(unexpected))
        # Symlinks must not turn an allowed output path into an unrelated input.
        if any((self.root / p).is_symlink() for p in paths):
            raise RuntimeError("Symlink outputs are not supported")
        return sorted(paths)

    def commit_changes(self, amend=False):
        paths = self.changed()
        if not paths:
            return False
        self.git("add", "-A", "--", *paths)
        if amend:
            self.git("commit", "--amend", "--no-edit")
        else:
            self.git("commit", "-m", self.args.message)
        return True

    def checkpoint(self, label):
        # base..HEAD consists only of this writer's commits, including after rebase.
        patch = self.git("format-patch", "--stdout", "--binary", f"{self.base}..HEAD").stdout
        (self.recovery / f"{label}.patch").write_text(patch, encoding="utf-8")
        (self.recovery / f"{label}.json").write_text(json.dumps({
            "kind": self.args.kind, "base": self.base,
            "head": self.git("rev-parse", "HEAD").stdout.strip(),
            "note": "Review on a fresh branch; never replay an SNS post to restore its record.",
        }, indent=2) + "\n", encoding="utf-8")

    def fetch(self):
        previous = self.git("rev-parse", "refs/remotes/origin/main").stdout.strip()
        self.git("fetch", "--no-tags", "origin", "refs/heads/main:refs/remotes/origin/main")
        current = self.git("rev-parse", "refs/remotes/origin/main").stdout.strip()
        # Explicitly verify ancestry as well as relying on fetch's ref checks.
        if self.git("merge-base", "--is-ancestor", previous, current, check=False).returncode:
            raise RuntimeError("main history was rewritten; refusing to integrate or push")
        return current

    def validate(self):
        if self.args.kind != "ingest":
            return
        # Run against the integrated main on EVERY attempt, before its push.
        subprocess.run(["npm", "ci"], cwd=self.root / "databank", check=True)
        subprocess.run(["npm", "run", "build"], cwd=self.root / "databank", check=True)
        # prebuild regenerates these tracked indexes; include their new values.
        ahead = self.git("rev-parse", "HEAD").stdout.strip() != self.base
        self.commit_changes(amend=ahead)

    def output(self, persisted):
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as out:
                out.write(f"persisted={'true' if persisted else 'false'}\n")

    def run(self):
        self.output(False)
        # Never smuggle pre-existing feature-branch commits into main.
        if self.git("merge-base", "--is-ancestor", self.base, "refs/remotes/origin/main", check=False).returncode:
            raise RuntimeError("Checkout is not a main ancestor; use a fresh main checkout")
        # An absent change is a successful no-op, without network or deployment.
        if not self.commit_changes():
            print("No changes to persist")
            return
        self.checkpoint("original")
        for attempt in range(1, self.args.attempts + 1):
            remote = self.fetch()
            rebase = self.git("-c", "core.hooksPath=/dev/null", "rebase", remote, check=False)
            if rebase.returncode:
                self.git("rebase", "--abort")
                raise RuntimeError("Rebase conflict; aborted. Review the recovery patch; no push performed.")
            self.base = remote
            self.validate()
            self.checkpoint(f"attempt-{attempt}")
            push = self.git("push", "origin", "HEAD:refs/heads/main", check=False)
            if not push.returncode:
                self.output(True)
                print(f"Update persisted (attempt {attempt})")
                return
            current = self.fetch()
            # A lost push response may mean our commit was already accepted.
            if not self.git("merge-base", "--is-ancestor", "HEAD", current, check=False).returncode:
                self.output(True)
                print("Update already present on main")
                return
            if current == remote:
                raise RuntimeError("Push failed without a main advance (permissions/network/rules); no retry.")
            if attempt < self.args.attempts:
                print(f"main advanced during push; retry {attempt + 1}/{self.args.attempts}")
                time.sleep(attempt)
        raise RuntimeError("main kept advancing; retry limit reached. Recovery patch retained.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--kind", choices=("ingest", "sns", "art"), required=True)
    parser.add_argument("--message", required=True)
    parser.add_argument("--attempts", type=int, choices=range(1, 6), default=4)
    args = parser.parse_args()
    try:
        Update(args).run()
    except (RuntimeError, subprocess.CalledProcessError) as error:
        print(f"Update stopped: {error}", file=sys.stderr)
        if isinstance(error, subprocess.CalledProcessError) and error.stderr:
            print(error.stderr, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
