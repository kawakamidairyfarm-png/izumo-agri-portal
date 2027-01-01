"""Local integration tests: real Git races; no GitHub, SNS, or Pages requests."""

import json
import os
from pathlib import Path
import shlex
import shutil
import subprocess
import sys
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / ".github/scripts/push_update.py"


def git(repo, *args, check=True):
    return subprocess.run(["git", "-C", str(repo), *args], check=check,
                          text=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def write(repo, path, content):
    target = repo / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(content, encoding="utf-8")


class PersistenceTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.remote = self.root / "remote.git"
        self.worker = self.root / "worker"
        self.peer = self.root / "peer"
        git(self.root, "init", "--bare", "--initial-branch=main", str(self.remote))
        git(self.root, "clone", str(self.remote), str(self.worker))
        self.identity(self.worker)
        for path, text in {
            ".gitignore": "node_modules/\ndist/\n",
            "databank/.gitignore": "data/transcripts_private/\n",
            "databank/data/episodes.json": '["base"]\n',
            "databank/data/sns-posted.json": '["already-posted"]\n',
            "databank/data/topics.json": '{}\n',
            "databank/data/transcripts/old.txt": 'original transcript\n',
        }.items():
            write(self.worker, path, text)
        git(self.worker, "add", ".")
        git(self.worker, "commit", "-m", "base")
        git(self.worker, "push", "origin", "main")
        self.base = git(self.worker, "rev-parse", "HEAD").stdout.strip()
        git(self.root, "clone", str(self.remote), str(self.peer))
        self.identity(self.peer)
        self.env = dict(os.environ, RUNNER_TEMP=str(self.root / "recovery"),
                        GITHUB_OUTPUT=str(self.root / "output"))
        bindir = self.root / "bin"
        bindir.mkdir()
        fake_npm = bindir / "npm"
        fake_npm.write_text('''#!/usr/bin/env python3
import json, os, pathlib, subprocess, sys
if sys.argv[1:] == ['run', 'build']:
    root = pathlib.Path.cwd()
    head = subprocess.check_output(['git','rev-parse','HEAD'], text=True).strip()
    posts = json.loads((root/'data/sns-posted.json').read_text())
    with open(os.environ['BUILD_LOG'], 'a') as log:
        log.write(json.dumps({'head':head,'posts':posts})+'\\n')
    if os.environ.get('BUILD_FAIL') == '1': sys.exit(42)
    (root/'data/topics.json').write_text(json.dumps({'validated':posts})+'\\n')
    if os.environ.get('BUILD_UNEXPECTED') == '1':
        (root/'package-lock.json').write_text('unexpected change')
''', encoding="utf-8")
        fake_npm.chmod(0o755)
        self.env.update(PATH=str(bindir) + os.pathsep + os.environ["PATH"],
                        BUILD_LOG=str(self.root / "builds.jsonl"))

    @staticmethod
    def identity(repo):
        git(repo, "config", "user.name", "Local Test")
        git(repo, "config", "user.email", "test@example.invalid")

    def peer_commit(self, path, text):
        write(self.peer, path, text)
        git(self.peer, "add", "--", path)
        git(self.peer, "commit", "-m", "concurrent writer")
        git(self.peer, "push", "origin", "main")

    def update(self, kind="ingest", attempts=4):
        return subprocess.run([sys.executable, str(SCRIPT), "--kind", kind,
                               "--message", "local update", "--attempts", str(attempts)],
                              cwd=self.worker, env=self.env, text=True,
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE)

    def remote_text(self, path):
        return git(self.remote, "show", "main:" + path).stdout

    def builds(self):
        log = self.root / "builds.jsonl"
        return [json.loads(line) for line in log.read_text().splitlines()] if log.exists() else []

    def race_on_push(self, forever=False, reject=False):
        if reject:
            hook = self.remote / "hooks/pre-receive"
            hook.write_text("#!/bin/sh\nexit 1\n")
        else:
            racer = self.root / "race.py"
            racer.write_text('''import json, pathlib, subprocess, sys
peer=pathlib.Path(sys.argv[1]); count=pathlib.Path(sys.argv[2])
n=int(count.read_text())+1 if count.exists() else 1
count.write_text(str(n))
if n>1 and sys.argv[3]!='forever': sys.exit(0)
def git(*a): subprocess.run(['git','-C',str(peer),*a],check=True,stdout=subprocess.DEVNULL)
git('fetch','origin'); git('reset','--hard','origin/main')
p=peer/'databank/data/sns-posted.json'
posts=json.loads(p.read_text()); posts.append('race-'+str(n)); p.write_text(json.dumps(posts)+'\\n')
git('add',str(p)); git('commit','-m','concurrent SNS record'); git('push','origin','main')
''')
            hook = self.worker / ".git/hooks/pre-push"
            hook.write_text("#!/bin/sh\nexec " + shlex.join([
                sys.executable, str(racer), str(self.peer), str(self.root / "races"),
                "forever" if forever else "once",
            ]) + "\n")
        hook.chmod(0o755)

    def test_stale_checkout_preserves_sns_and_regenerates_indexes(self):
        self.peer_commit("databank/data/sns-posted.json", '["already-posted","new-post"]\n')
        write(self.worker, "databank/data/episodes.json", '["base","new-episode"]\n')
        write(self.worker, "databank/data/transcripts/new.txt", "new transcript\n")
        result = self.update()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(self.remote_text("databank/data/sns-posted.json")), ["already-posted", "new-post"])
        self.assertIn("new-episode", self.remote_text("databank/data/episodes.json"))
        self.assertIn("new-post", self.remote_text("databank/data/topics.json"))
        self.assertEqual(self.remote_text("databank/data/transcripts/new.txt"), "new transcript\n")
        self.assertEqual(len(self.builds()), 1)

    def test_push_time_race_revalidates_integrated_main(self):
        self.race_on_push()
        write(self.worker, "databank/data/episodes.json", '["base","new"]\n')
        result = self.update()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("attempt 2", result.stdout)
        self.assertEqual([b["posts"] for b in self.builds()], [["already-posted"], ["already-posted", "race-1"]])
        self.assertIn("race-1", self.remote_text("databank/data/topics.json"))

    def test_conflict_aborts_without_overwriting_and_patch_is_recoverable(self):
        self.peer_commit("databank/data/episodes.json", '["remote-edit"]\n')
        before = git(self.remote, "rev-parse", "main").stdout
        write(self.worker, "databank/data/episodes.json", '["local-edit"]\n')
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Rebase conflict", result.stderr)
        self.assertEqual(git(self.remote, "rev-parse", "main").stdout, before)
        self.assertFalse((self.worker / ".git/rebase-merge").exists())
        self.assertEqual(self.builds(), [])
        recovery = self.root / "recovery/autoupdate-recovery/original.patch"
        target = self.root / "recovered"
        git(self.root, "clone", str(self.remote), str(target))
        self.identity(target)
        git(target, "checkout", "-b", "recovery", self.base)
        git(target, "am", str(recovery))
        self.assertIn("local-edit", (target / "databank/data/episodes.json").read_text())

    def test_build_failure_never_pushes(self):
        self.env["BUILD_FAIL"] = "1"
        write(self.worker, "databank/data/episodes.json", '["broken"]\n')
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(git(self.remote, "rev-parse", "main").stdout.strip(), self.base)
        self.assertNotIn("persisted=true", (self.root / "output").read_text())

    def test_repeated_races_stop_at_limit_and_keep_every_remote_record(self):
        self.race_on_push(forever=True)
        write(self.worker, "databank/data/episodes.json", '["pending"]\n')
        result = self.update(attempts=2)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("retry limit", result.stderr)
        self.assertEqual(json.loads(self.remote_text("databank/data/sns-posted.json")), ["already-posted", "race-1", "race-2"])
        self.assertEqual(self.remote_text("databank/data/episodes.json"), '["base"]\n')
        self.assertTrue((self.root / "recovery/autoupdate-recovery/attempt-2.patch").exists())

    def test_permission_rejection_is_not_retried(self):
        self.race_on_push(reject=True)
        write(self.worker, "databank/data/episodes.json", '["pending"]\n')
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("without a main advance", result.stderr)
        self.assertEqual(len(self.builds()), 1)

    def test_no_change_has_no_build_or_push(self):
        self.race_on_push(reject=True)
        result = self.update()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.builds(), [])
        self.assertNotIn("persisted=true", (self.root / "output").read_text())

    def test_original_unconditional_push_reproduces_fetch_first(self):
        self.peer_commit("databank/data/sns-posted.json", '["already-posted","new-post"]\n')
        write(self.worker, "databank/data/episodes.json", '["pending"]\n')
        git(self.worker, "add", ".")
        git(self.worker, "commit", "-m", "old workflow candidate")
        result = git(self.worker, "push", "origin", "HEAD:main", check=False)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("rejected", result.stderr)
        self.assertNotIn("pending", self.remote_text("databank/data/episodes.json"))

    def test_unexpected_changes_fail_before_commit(self):
        for path in ("databank/data/sns-posted.json", "databank/src/anything.ts"):
            with self.subTest(path=path):
                write(self.worker, path, "do not include\n")
                result = self.update()
                self.assertNotEqual(result.returncode, 0)
                self.assertIn("Unexpected modified paths", result.stderr)
                self.assertEqual(git(self.worker, "rev-parse", "HEAD").stdout.strip(), self.base)
                git(self.worker, "reset", "--hard", self.base)
                git(self.worker, "clean", "-fd")

    def test_private_transcript_is_not_in_commit_or_recovery(self):
        write(self.worker, "databank/data/transcripts_private/secret.txt", "PRIVATE-CONTENT")
        write(self.worker, "databank/data/episodes.json", '["public-metadata"]\n')
        self.assertEqual(self.update().returncode, 0)
        patches = (self.root / "recovery/autoupdate-recovery").glob("*.patch")
        self.assertTrue(all("PRIVATE-CONTENT" not in p.read_text() for p in patches))
        self.assertNotIn("transcripts_private", git(self.remote, "ls-tree", "-r", "main").stdout)

    def test_sns_persistence_preserves_concurrent_ingest_without_running_build(self):
        self.peer_commit("databank/data/episodes.json", '["base","remote-ingest"]\n')
        write(self.worker, "databank/data/sns-posted.json", '["already-posted","sent-once"]\n')
        result = self.update(kind="sns")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("remote-ingest", self.remote_text("databank/data/episodes.json"))
        self.assertIn("sent-once", self.remote_text("databank/data/sns-posted.json"))
        self.assertEqual(self.builds(), [])

    def test_art_persistence_preserves_sns_records(self):
        self.peer_commit("databank/data/sns-posted.json", '["already-posted","new-post"]\n')
        write(self.worker, "databank/data/sns-art/sample.svg", "<svg/>\n")
        result = self.update(kind="art")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.remote_text("databank/data/sns-art/sample.svg"), "<svg/>\n")
        self.assertIn("new-post", self.remote_text("databank/data/sns-posted.json"))

    def test_unexpected_build_output_is_not_pushed(self):
        self.env["BUILD_UNEXPECTED"] = "1"
        write(self.worker, "databank/data/episodes.json", '["pending"]\n')
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("Unexpected modified paths", result.stderr)
        self.assertEqual(git(self.remote, "rev-parse", "main").stdout.strip(), self.base)

    def test_feature_branch_commits_cannot_enter_main(self):
        write(self.worker, "databank/src/feature.ts", "unrelated code\n")
        git(self.worker, "add", ".")
        git(self.worker, "commit", "-m", "feature")
        write(self.worker, "databank/data/episodes.json", '["pending"]\n')
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("not a main ancestor", result.stderr)
        self.assertEqual(git(self.remote, "rev-parse", "main").stdout.strip(), self.base)

    def test_main_history_rewrite_stops_before_push(self):
        # Only a disposable local bare repository is rewritten in this test.
        self.peer_commit("databank/data/episodes.json", '["later"]\n')
        git(self.worker, "fetch", "origin")
        git(self.remote, "update-ref", "refs/heads/main", self.base)
        write(self.worker, "databank/data/episodes.json", '["pending"]\n')
        result = self.update()
        self.assertNotEqual(result.returncode, 0)
        self.assertTrue("history was rewritten" in result.stderr or "non-fast-forward" in result.stderr)
        self.assertEqual(self.builds(), [])
        self.assertEqual(git(self.remote, "rev-parse", "main").stdout.strip(), self.base)

    def test_lost_success_response_does_not_replay_or_duplicate_update(self):
        real_git = shutil.which("git")
        wrapper = self.root / "bin/git"
        wrapper.write_text('''#!/usr/bin/env python3
import os, subprocess, sys
real=os.environ['REAL_GIT']
if sys.argv[1:2] == ['push']:
    result=subprocess.run([real, *sys.argv[1:]])
    if result.returncode == 0:
        print('simulated lost success response', file=sys.stderr)
        sys.exit(1)
    sys.exit(result.returncode)
os.execv(real, [real, *sys.argv[1:]])
''')
        wrapper.chmod(0o755)
        self.env["REAL_GIT"] = real_git
        write(self.worker, "databank/data/episodes.json", '["base","new"]\n')
        result = self.update()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("already present", result.stdout)
        self.assertEqual(len(self.builds()), 1)
        self.assertEqual(git(self.remote, "rev-list", "--count", f"{self.base}..main").stdout.strip(), "1")
        self.assertIn("persisted=true", (self.root / "output").read_text())

    def test_already_applied_update_does_not_amend_remote_commit(self):
        self.peer_commit("databank/data/episodes.json", '["base","same-update"]\n')
        peer_head = git(self.remote, "rev-parse", "main").stdout.strip()
        write(self.worker, "databank/data/episodes.json", '["base","same-update"]\n')
        result = self.update()
        self.assertEqual(result.returncode, 0, result.stderr)
        # Any generated-index commit must descend from the untouched peer commit.
        self.assertEqual(git(self.remote, "merge-base", "--is-ancestor", peer_head, "main").returncode, 0)
        self.assertEqual(json.loads(self.remote_text("databank/data/episodes.json")), ["base", "same-update"])


if __name__ == "__main__":
    unittest.main()
