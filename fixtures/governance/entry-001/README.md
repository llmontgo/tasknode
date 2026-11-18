# Governance Entry 001

The November 9, 2026 archive contains runs 14 through 24 and eight rank receipts per run. The five recommendations are the operator’s synthesis of runs 15 and 24. Their November 18 evidence review and two related public task snapshots accompany the recorded answers.

The source article and import manifest are pinned to [the November 9 editorial record](https://github.com/postfiatorg/postfiatorg.github.io/blob/a6da801acd369f7b344e5952c494afacf307a384/content/governance/2026-11-09-network-priorities.md). The dated scope draft supports the partial finding on the second action.

From the repository root, run:

```sh
node scripts/governance-replay-smoke.mjs --fixture entry-001
TASKNODE_GOVERNANCE_REPLAY=1 npm run build
```

The smoke test requires Python 3 and the repository’s Node dependencies. It verifies the original ZIP, repeats the import and tests a modified receipt. An enabled build places the immutable replay under `/governance/entry-001/replay.html` and links it from Docs. For a container build, pass `--build-arg TASKNODE_GOVERNANCE_REPLAY=1`. The default build omits this page and its evidence files.
