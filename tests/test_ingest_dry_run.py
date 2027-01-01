"""Exercise the real ingest producer without accessing note or pody."""

import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class IngestTests(unittest.TestCase):
    def test_dry_run_leaves_inbox_and_index_unchanged_then_real_ingest_is_idempotent(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "scripts").mkdir()
            (root / "data").mkdir()
            (root / "inbox").mkdir()
            shutil.copy(ROOT / "databank/scripts/ingest.mjs", root / "scripts/ingest.mjs")
            (root / "data/episodes.json").write_text("[]\n")
            (root / "data/note_paid.json").write_text("{}\n")
            source = root / "inbox/20261231_検証専用.txt"
            source.write_text("これは実際の配信本文ではなく、保存処理の検証に使う架空の文章です。" * 4 + "\n")
            output = root / "github-output"
            env = dict(os.environ, GITHUB_OUTPUT=str(output))
            env.pop("GITHUB_STEP_SUMMARY", None)
            def run(*args):
                return subprocess.run(["node", "scripts/ingest.mjs", "--no-note", "--no-pody", *args],
                                      cwd=root, env=env, text=True, capture_output=True, check=True)
            before = {str(p.relative_to(root)): p.read_bytes() for p in root.rglob("*") if p.is_file()}
            run("--dry-run")
            for path, content in before.items():
                self.assertEqual((root / path).read_bytes(), content)
            self.assertIn("changed=false", output.read_text())
            self.assertFalse((root / "data/transcripts").exists())
            run()
            self.assertFalse(source.exists())
            self.assertIn("changed=true", output.read_text())
            after = (root / "data/episodes.json").read_bytes()
            output.unlink()
            run()
            self.assertEqual((root / "data/episodes.json").read_bytes(), after)
            self.assertIn("changed=false", output.read_text())


if __name__ == "__main__":
    unittest.main()
