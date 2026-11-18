import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";

const fixture = new URL("../fixtures/governance/entry-001/", import.meta.url);
const base = "/governance/entry-001/";
const pins = {
  "evidence.zip": "f4bcc63566ec86fa4ae61849da99d8d7bddc5eafe0aede3fb7aa227a3a5b7474",
  "entry-import.json": "64e3f680b427673d30de0923c001d7fecd70608be3194bad9e24e9d3f46f2d2c",
  "task-snapshots.json": "f690c215eb87ed62b54d4de19c8119199838e63a44f141693175adc433c6819c",
  "minimum-delivery-scope.md": "29f7aaed1bcc3f9c3d1f85c8671d182be813eb806ca85cfd3137aafd527058e0",
};

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

function renderDecision(runs, manifest, tasks) {
  const turns = runs.map(({ seq, question, answer, raw_output_sha256 }) => {
    const label = seq === 24 ? " · Final guidance" : seq === 17 ? " · Shorter input" : "";
    return `<details id="run-${seq}" ${seq === 24 ? "open" : ""}><summary>Run ${seq}${label}</summary>
      <details><summary>Frozen question</summary><pre>${escapeHtml(question)}</pre></details>
      <h3>Recorded answer</h3><pre>${escapeHtml(answer)}</pre>
      <p>Raw output SHA-256 <code>${escapeHtml(raw_output_sha256)}</code></p></details>`;
  });
  const actions = manifest.decisionBody.editorialActions.map(({ position, textMarkdown }, index) => {
    const [title, description] = textMarkdown.slice(2).split("** ");
    const observation = position === 2
      ? '<strong>Partial.</strong> The <a href="minimum-delivery-scope.md">November 10 scope draft</a> sets milestones. Owner acceptance and delivery are unverified.'
      : "<strong>Unverified.</strong> No qualifying implementation receipt was linked in the November 18 review.";
    return `<details id="action-${position}"><summary>${escapeHtml(title)}</summary><p>${escapeHtml(description)}</p>
      <p>${observation}</p><p>Action ID <code>${escapeHtml(manifest.actionIds[index])}</code></p></details>`;
  });
  const histories = tasks.map(task => `<details><summary>${escapeHtml(task.title)}</summary><p>Recorded state · ${escapeHtml(task.state)}</p>
    <ol>${task.timeline.map(event => `<li>${escapeHtml(event.label)} · <time>${escapeHtml(event.time)}</time></li>`).join("")}</ol>
    <p>Observed ${escapeHtml(task.observedAt)} · <a href="${escapeHtml(task.source)}">Current task record</a></p></details>`);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>November 9 governance decision · Task Node</title><link rel="icon" href="/favicon.svg">
    <style>html{color-scheme:light dark}body{font:1rem/1.6 system-ui;margin:auto;max-width:48rem;padding:1.2rem}pre,code{white-space:pre-wrap;overflow-wrap:anywhere}pre{font:inherit}details{border-top:1px solid #8888;padding:.6rem 0}summary{cursor:pointer}h1,h2{line-height:1.2}a{color:LinkText}</style></head>
    <body><main><a href="/#docs">Task Node Docs</a><h1>November 9 governance decision</h1>
    <p>Entry 001 · November 9, 2026 · DeepSeek-V4.1-Flash-1017</p>
    <nav><a href="#run-24">Final guidance</a> · <a href="#actions">Five recommendations</a> · <a href="#evidence">Download evidence</a></nav>
    <h2 id="actions">What followed the decision</h2><p>The operator drew these five recommendations from runs 15 and 24. Evidence status as of November 18, 2026.</p>
    ${actions.join("")}<h2>Task histories</h2><p>Both offers predate the decision. Each history is shown for context. Implementation links are unverified.</p>
    ${histories.join("")}<h2>Recorded exchanges</h2>${turns.join("")}
    <h2 id="evidence">Verify the evidence</h2><p><a href="evidence.zip" download>Download the original archive</a> · <a href="check_archive.py" download>Download the verifier</a></p>
    <pre><code>python3 check_archive.py evidence.zip</code></pre><p>Archive SHA-256 <code>${pins["evidence.zip"]}</code></p>
    <p>Final entry SHA-256 <code>${escapeHtml(manifest.decisionBody.archivedHead)}</code></p></main></body></html>`;
}

// Pin the original bytes before projecting any record into the member-facing view.
export function importEntry(directory = fixture) {
  const files = new Map();
  for (const [name, expected] of Object.entries(pins)) {
    const bytes = readFileSync(new URL(name, directory));
    if (createHash("sha256").update(bytes).digest("hex") !== expected) {
      throw new Error(`integrity_failed: ${name}`);
    }
    files.set(name, bytes);
  }
  const log = "log-entries.jsonl";
  const archived = unzipSync(files.get("evidence.zip"), { filter: file => file.name === log });
  const runs = new TextDecoder().decode(archived[log]).trimEnd().split("\n").map(line => JSON.parse(line));
  const page = renderDecision(runs, JSON.parse(files.get("entry-import.json")), JSON.parse(files.get("task-snapshots.json")));
  files.set("check_archive.py", readFileSync(new URL("check_archive.py", fixture)));
  files.set("replay.html", page);
  const final = runs.at(-1);
  files.set("final-answer.json", JSON.stringify({
    run: final.seq,
    answer: final.answer,
    model: final.model,
    rankReceipts: final.ranks_answered,
    entrySha256: final.entry_sha256,
  }));
  return files;
}

export function governanceReplay() {
  return {
    name: "governance-entry-001",
    generateBundle() {
      for (const [name, source] of importEntry()) {
        this.emitFile({ type: "asset", fileName: base.slice(1) + name, source });
      }
    },
    configureServer(server) {
      const files = importEntry();
      server.middlewares.use((req, res, next) => {
        const path = req.url.split("?")[0];
        if (!path.startsWith(base) || !files.has(path.slice(base.length))) return next();
        const name = path.slice(base.length);
        const mime = { html: "text/html", md: "text/plain", json: "application/json", py: "text/plain", zip: "application/zip" };
        res.setHeader("Content-Type", mime[name.split(".").at(-1)]);
        res.end(files.get(name));
      });
    },
  };
}
