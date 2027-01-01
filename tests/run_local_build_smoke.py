#!/usr/bin/env python3
"""Real ingest + npm build + push, exclusively against disposable local Git.

Requires Node, Python, Git, and an npm cache populated by `npm ci` in databank.
Every npm invocation is offline. Never invokes SNS producers or Pages deployment.
"""

import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

SOURCE = Path(__file__).resolve().parents[1]


def command(args, cwd, env=None):
    result = subprocess.run(args, cwd=cwd, env=env, text=True, capture_output=True)
    if result.returncode:
        sys.stderr.write(result.stdout[-4000:] + result.stderr[-4000:])
        raise RuntimeError(f"Local smoke command failed: {args[0]}")
    return result.stdout


def git(repo, *args):
    return command(["git", *args], repo)


with tempfile.TemporaryDirectory(prefix="databank-smoke-") as tmp:
    root = Path(tmp)
    remote, worker, peer = (root / name for name in ("remote.git", "worker", "peer"))
    git(root, "clone", "--bare", str(SOURCE), str(remote))
    # Actions pull requests may check out a detached HEAD, without a local main.
    # Test the actual checked-out revision, never a stale local main branch.
    source_head = git(SOURCE, "rev-parse", "HEAD").strip()
    git(remote, "update-ref", "refs/heads/main", source_head)
    git(remote, "symbolic-ref", "HEAD", "refs/heads/main")
    for dest in (worker, peer):
        git(root, "clone", "--branch", "main", str(remote), str(dest))
        git(dest, "config", "user.name", "Local smoke test")
        git(dest, "config", "user.email", "smoke@example.invalid")
    base = git(worker, "rev-parse", "HEAD").strip()
    inbox = worker / "databank/inbox/20990101_ローカル検証専用.txt"
    inbox.parent.mkdir(exist_ok=True)
    inbox.write_text("これは保存処理の検証にのみ使用する架空の文章です。牛の飼料について話します。" * 10 + "\n")
    env = dict(os.environ, RUNNER_TEMP=str(root / "recovery"),
               GITHUB_OUTPUT=str(root / "output"), NPM_CONFIG_OFFLINE="true")
    env.pop("GITHUB_STEP_SUMMARY", None)
    command(["node", "scripts/ingest.mjs", "--no-note", "--no-pody"], worker / "databank", env)
    posted = peer / "databank/data/sns-posted.json"
    posts = json.loads(posted.read_text())
    marker = {"id": "local-smoke-only", "sns": "fixture", "at": "2099-01-01T00:00:00Z"}
    posts["posts"].append(marker)
    posted.write_text(json.dumps(posts, ensure_ascii=False, indent=1) + "\n")
    git(peer, "add", "databank/data/sns-posted.json")
    git(peer, "commit", "-m", "local SNS receipt fixture (no post sent)")
    git(peer, "push", "origin", "HEAD:main")
    log = command([sys.executable, str(SOURCE / ".github/scripts/push_update.py"),
                   "--kind", "ingest", "--message", "local ingestion fixture"], worker, env)
    actual = json.loads(git(remote, "show", "main:databank/data/sns-posted.json"))
    assert actual == posts, "Concurrent SNS receipts changed"
    entries = json.loads(git(remote, "show", "main:databank/data/episodes.json"))
    fixture = [e for e in entries if e["date"] == "2099-01-01" and e["title"] == "ローカル検証専用"]
    assert len(fixture) == 1
    assert not inbox.exists()
    assert "persisted=true" in (root / "output").read_text()
    assert not git(SOURCE, "diff", "--name-only", "--", "databank/data", "databank/inbox").strip()
    print(json.dumps({
        "result": "PASS", "base_sha": base,
        "real_ingest": True, "real_npm_ci_and_build_offline": True,
        "local_bare_remote_only": True, "concurrent_sns_records_preserved": True,
        "fixture_registered_once": True, "source_databank_unchanged": True,
        "build_summary": [line for line in log.splitlines() if line.startswith("書き出し:")],
    }, ensure_ascii=False, indent=2))
