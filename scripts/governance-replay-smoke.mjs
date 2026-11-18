import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { importEntry } from "./governance-replay.mjs";

const fixture = fileURLToPath(new URL("../fixtures/governance/entry-001/", import.meta.url));
const temp = mkdtempSync(join(tmpdir(), "governance-entry-001-"));
try {
  const files = importEntry();
  assert.deepEqual(importEntry(), files);
  const final = JSON.parse(files.get("final-answer.json"));
  assert.equal(final.run, 24);
  assert.equal(final.rankReceipts, 8);
  assert.equal(final.entrySha256, "4b0494cc0e98fd63925810c4cd6e8377a7201bd86d174892e6b80a3f9b051b78");
  const page = files.get("replay.html");
  assert.equal((page.match(/id="run-\d+"/g) || []).length, 11);
  assert.equal((page.match(/id="action-\d+"/g) || []).length, 5);
  assert.equal((page.match(/<strong>Partial\./g) || []).length, 1);
  assert.equal((page.match(/<strong>Unverified\./g) || []).length, 4);
  assert.match(page, /id="run-24" open/);
  assert.match(page, /4b0494cc0e98fd63925810c4cd6e8377a7201bd86d174892e6b80a3f9b051b78/);
  const report = execFileSync("python3", [join(fixture, "check_archive.py"), join(fixture, "evidence.zip")], { encoding: "utf8" });
  assert.match(report, /88 rank receipts/);
  cpSync(fixture, temp, { recursive: true });
  execFileSync("python3", ["-c", `
import json, sys, zipfile
from pathlib import Path
path = Path(sys.argv[1]) / "evidence.zip"
with zipfile.ZipFile(path) as original, zipfile.ZipFile(path.with_suffix(".changed"), "w") as changed:
    for item in original.infolist():
        data = original.read(item)
        if item.filename == "receipts/entry-24/replay-rank0.json":
            receipt = json.loads(data)
            receipt["output_token_ids"][0] += 1
            data = json.dumps(receipt).encode()
        changed.writestr(item, data)
path.with_suffix(".changed").replace(path)
`, temp]);
  assert.throws(() => importEntry(pathToFileURL(temp + "/")), /integrity_failed: evidence\.zip/);
  assert.deepEqual(importEntry(), files);
  process.stdout.write(report + "Repeat import, five action verdicts and corrupted receipt checks passed.\n");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
