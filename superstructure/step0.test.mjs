import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(HERE, "..");
const SCHEMAS_DIR = path.join(HERE, "schemas");
const PATHS_TOML = path.join(HERE, "paths.toml");

function parsePathsToml(text) {
  const result = { version: null, components: {} };
  let currentId = null;
  let currentArrayKey = null;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/#.*$/, "").trim();
    if (!line) continue;

    if (currentArrayKey) {
      if (line === "]") {
        currentArrayKey = null;
        continue;
      }
      const itemMatch = line.match(/^"([^"]+)",?$/);
      assert.ok(itemMatch, `Invalid TOML array item: ${rawLine}`);
      result.components[currentId][currentArrayKey].push(itemMatch[1]);
      continue;
    }

    const versionMatch = line.match(/^version\s*=\s*(\d+)$/);
    if (versionMatch && !currentId) {
      result.version = Number(versionMatch[1]);
      continue;
    }

    const sectionMatch = line.match(/^\[components\."([^"]+)"\]$/);
    if (sectionMatch) {
      currentId = sectionMatch[1];
      assert.equal(result.components[currentId], undefined, `Duplicate component in paths.toml: ${currentId}`);
      result.components[currentId] = { repo: null, paths: [], tests: [] };
      continue;
    }

    assert.ok(currentId, `Unexpected line before component header: ${rawLine}`);
    const repoMatch = line.match(/^repo\s*=\s*"([^"]+)"$/);
    if (repoMatch) {
      result.components[currentId].repo = repoMatch[1];
      continue;
    }

    const emptyArrayMatch = line.match(/^(paths|tests)\s*=\s*\[\s*\]$/);
    if (emptyArrayMatch) {
      result.components[currentId][emptyArrayMatch[1]] = [];
      continue;
    }

    const startArrayMatch = line.match(/^(paths|tests)\s*=\s*\[$/);
    if (startArrayMatch) {
      currentArrayKey = startArrayMatch[1];
      continue;
    }

    assert.fail(`Unsupported TOML line in paths.toml: ${rawLine}`);
  }

  assert.equal(currentArrayKey, null, "Unclosed array in paths.toml");
  return result;
}

function loadSchemas() {
  const files = readdirSync(SCHEMAS_DIR).filter((file) => file.endsWith(".schema.json")).sort();
  const schemas = new Map();
  for (const file of files) {
    const parsed = JSON.parse(readFileSync(path.join(SCHEMAS_DIR, file), "utf8"));
    schemas.set(file, parsed);
  }
  return schemas;
}

function resolveRef(schemas, currentFile, ref) {
  const [filePart, pointerPart] = ref.split("#");
  const targetFile = filePart || currentFile;
  const doc = schemas.get(targetFile);
  assert.ok(doc, `Unresolved schema file ref "${ref}" from ${currentFile}`);
  if (!pointerPart) return { file: targetFile, schema: doc };
  const parts = pointerPart.replace(/^\//, "").split("/");
  let node = doc;
  for (const part of parts) {
    assert.ok(node && typeof node === "object" && part in node, `Unresolved pointer "${ref}" from ${currentFile}`);
    node = node[part];
  }
  return { file: targetFile, schema: node };
}

function walkRefs(node, currentFile, schemas) {
  if (!node || typeof node !== "object") return;
  if (typeof node.$ref === "string") {
    resolveRef(schemas, currentFile, node.$ref);
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) {
      for (const item of value) walkRefs(item, currentFile, schemas);
    } else if (value && typeof value === "object") {
      walkRefs(value, currentFile, schemas);
    }
  }
}

test("paths.toml covers all 28 components with clean, duplicate-free paths", () => {
  const parsed = parsePathsToml(readFileSync(PATHS_TOML, "utf8"));
  assert.equal(parsed.version, 1);

  const ids = Object.keys(parsed.components);
  assert.equal(ids.length, 28, "Expected 28 component rows (29 seeded rows minus 1 pair)");

  const idPattern = /^ss:component:[a-z0-9][a-z0-9._-]*$/;
  const allowedRepos = new Set(["postfiatorg/postfiatl1v2", "postfiatorg/tasknode", "none"]);

  for (const [id, entry] of Object.entries(parsed.components)) {
    assert.match(id, idPattern);
    assert.ok(allowedRepos.has(entry.repo), `Unexpected repo "${entry.repo}" for ${id}`);

    assert.equal(new Set(entry.paths).size, entry.paths.length, `Duplicate paths in ${id}`);
    assert.equal(new Set(entry.tests).size, entry.tests.length, `Duplicate tests in ${id}`);
    for (const rel of [...entry.paths, ...entry.tests]) {
      assert.ok(!rel.startsWith("/"), `Leading slash forbidden in ${id}: ${rel}`);
    }

    if (entry.repo === "none") {
      assert.deepEqual(entry.paths, [], `Non-repo component ${id} must have empty paths`);
      assert.deepEqual(entry.tests, [], `Non-repo component ${id} must have empty tests`);
    } else {
      assert.ok(entry.paths.length > 0, `Repo component ${id} must list at least one code path`);
    }

    if (entry.repo === "postfiatorg/tasknode") {
      for (const rel of [...entry.paths, ...entry.tests]) {
        const full = path.join(REPO_ROOT, rel);
        assert.ok(existsSync(full), `Missing tasknode path "${rel}" referenced by ${id}`);
      }
    }
  }
});

test("JSON schemas in superstructure/schemas/ parse cleanly and resolve all $refs", () => {
  const schemas = loadSchemas();
  const expectedFiles = [
    "action.schema.json",
    "anchor.schema.json",
    "check.schema.json",
    "common.schema.json",
    "object.schema.json",
    "proposal.schema.json",
    "tools.schema.json",
  ];
  assert.deepEqual([...schemas.keys()], expectedFiles);

  for (const [file, schema] of schemas.entries()) {
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema", `${file} $schema`);
    assert.ok(typeof schema.$id === "string" && schema.$id.endsWith(file), `${file} $id`);
    walkRefs(schema, file, schemas);
  }
});

test("JSON schemas match Appendix B required fields, enums, and conditional rules", () => {
  const schemas = loadSchemas();
  const common = schemas.get("common.schema.json").$defs;
  const objCore = schemas.get("object.schema.json").$defs.SsObjectCore;
  const stateDef = schemas.get("object.schema.json").$defs.State;
  const check = schemas.get("check.schema.json");
  const action = schemas.get("action.schema.json");
  const proposal = schemas.get("proposal.schema.json");
  const anchor = schemas.get("anchor.schema.json");
  const tools = schemas.get("tools.schema.json").$defs;

  assert.deepEqual(common.Kind.enum, [
    "document_score",
    "proof",
    "test",
    "independent_read",
    "replay",
    "field",
    "live",
    "acceptance",
  ]);
  assert.deepEqual(common.ObjectType.enum, [
    "vertical",
    "component",
    "document",
    "change",
    "asset",
    "position",
    "pair",
    "set",
    "repository",
    "user",
    "ticker",
    "decision",
    "meeting",
  ]);
  assert.deepEqual(common.Visibility.enum, ["public", "operators", "private"]);
  assert.deepEqual(common.Status.enum, ["green", "yellow", "red", "grey"]);
  assert.deepEqual(common.GreyReason.enum, ["unassessed", "not_started", "parked"]);
  assert.deepEqual(common.Evidence.enum, ["solid", "partial", "hollow"]);
  assert.deepEqual(common.Actor.properties.auth.enum, ["wallet", "device", "system"]);
  assert.deepEqual(Object.keys(common.Conditions.properties), [
    "machines",
    "height",
    "release",
    "fault_injected",
    "notes",
  ]);
  assert.deepEqual(common.Verb.enum, [
    "create",
    "set_state",
    "assign",
    "attach_check",
    "confirm",
    "correct",
    "expire",
    "claim",
    "release",
    "open_task",
    "close_task",
    "decide",
    "revise",
    "amend",
    "retire",
    "anchor",
    "note",
  ]);
  assert.deepEqual(common.RefusalCode.enum, [
    "claimed_by_other",
    "stale_revision",
    "not_permitted",
    "green_requires_passing_check",
    "failing_check_in_force",
    "confirmation_by_same_account",
  ]);

  assert.ok(objCore.required.includes("needs"));
  assert.ok(objCore.properties.conditions_required);
  assert.equal(objCore.allOf.length, 4, "pair/set members and vertical weight rules");
  assert.ok(stateDef.required.includes("evidence"));
  assert.ok(stateDef.required.includes("actionable"));
  assert.equal(stateDef.allOf.length, 2, "yellow/red reason and grey_reason rules");

  assert.deepEqual(check.properties.proof.required, [
    "package",
    "theorems",
    "paths",
    "coverage",
    "outside",
  ]);
  assert.equal(check.properties.proof.properties.paths.uniqueItems, true);
  assert.equal(check.properties.proof.properties.theorems.uniqueItems, true);
  assert.equal(check.allOf.length, 3, "document_score/proof/live kind-to-payload rules");

  assert.ok(action.required.includes("prev_hash"));
  assert.ok(action.required.includes("hash"));
  assert.equal(proposal.properties.rule.maximum, 16);
  assert.equal(anchor.properties.schema.const, "pf.superstructure.anchor.v1");

  assert.deepEqual(
    tools.superstructure_score_output.properties.by_vertical.propertyNames,
    { $ref: "common.schema.json#/$defs/Id" },
  );
  assert.equal(tools.superstructure_score_output.properties.coverage.items, false);

  for (const toolName of [
    "superstructure_get",
    "superstructure_list",
    "superstructure_log",
    "superstructure_act",
    "superstructure_next",
    "superstructure_score",
  ]) {
    assert.ok(tools[`${toolName}_input`], `Missing ${toolName}_input`);
    assert.ok(tools[`${toolName}_output`], `Missing ${toolName}_output`);
  }
});

test("STEP 0 repository search returns only superstructure/ and trading_coach_v1.md line 318", () => {
  const output = execFileSync("git", ["grep", "-ni", "superstructure"], {
    cwd: REPO_ROOT,
    encoding: "utf8",
  });
  const nonSuperstructureHits = output
    .split(/\r?\n/)
    .filter(Boolean)
    .filter((line) => !line.startsWith("superstructure/"));

  assert.equal(nonSuperstructureHits.length, 1);
  assert.match(nonSuperstructureHits[0], /^prompts\/docs\/trading_coach_v1\.md:318:/);
});
