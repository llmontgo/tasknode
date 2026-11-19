# Hive Chat governance handoff · November 19, 2026

**A reader can open the November 9 governance decision inside Hive Chat on the Tailscale test instance.** The panel shows the recorded answer from run 24, links to the five recommendations, and offers the original evidence ZIP. This release renders a historical record. The remaining Phase 1 work is to let `goodalexander` ask a new question, start and stop a paid Vast run, and let other members watch it happen. Shared production Hive Chat has not received this release. [Open the test chat](http://100.89.219.44:18972/#hive-chat) · [Phase 1 spec](http://100.89.219.44:18971/#live-gpu-rental-in-hive-chat)

## Test the deployed build

1. Connect to Tailscale, open Hive Chat, and expand **Governance replay · November 9 decision**. The recorded run 24 answer should appear inside the conversation with the model name and eight rank receipts. Reading the replay requires no login or GPU rental.
2. Select **Inspect the five recommendations**. These are the operator’s synthesis of runs 15 and 24. The November 18 evidence review marked the engineering scope **Partial** and the other four **Unverified**. The two public task snapshots predate the decision and carry no implementation credit. [Decision and action records](http://100.89.219.44:18972/governance/entry-001/replay.html#actions)
3. Select **Download evidence**. To verify it independently, save the verifier beside the ZIP and run `python3 check_archive.py evidence.zip`. Look for 90 manifest checksums, 11 chained runs and 88 rank receipts. [Download the verifier](http://100.89.219.44:18972/governance/entry-001/check_archive.py)

On November 19, the desktop (1440 px) and mobile (390 px) browser checks passed through both Hive Chat and Docs. The Hive Chat test compared the displayed answer with the archived answer. A fresh download passed the verifier with SHA-256 `f4bcc63566ec86fa4ae61849da99d8d7bddc5eafe0aede3fb7aa227a3a5b7474` and final entry hash `4b0494cc0e98fd63925810c4cd6e8377a7201bd86d174892e6b80a3f9b051b78`. These checks cover signed-out reading. Operator authentication, live rental, model initialization, cancellation and billing still need end-to-end tests.

## Where the work lives

The Task Node checkout is `/home/postfiat/repos/tasknode-governance-replay`, branch `governance/entry-001-replay`. Commit `d2cdabd` added the verified fixture, importer and Docs view. Commit `f77ff8b` added the in-chat panel and is the deployed application revision.

| Area | Entry point |
|---|---|
| In-chat rendering | [HiveGroupChat.jsx](../../src/features/hive/HiveGroupChat.jsx) mounts [GovernanceReplay.jsx](../../src/features/hive/GovernanceReplay.jsx). Expanding the panel fetches the archived final answer. |
| Replay build and evidence | [Importer](../../scripts/governance-replay.mjs) verifies pinned inputs before emitting the page and answer JSON. [Entry 001 fixture](../../fixtures/governance/entry-001/README.md) includes the ZIP, verifier, editorial manifest, scope draft and task snapshots. |
| Acceptance and build | [Smoke test](../../scripts/governance-replay-smoke.mjs) covers repeat imports, five action verdicts and corruption. [Vite config](../../vite.config.js) reads the build flag. The default build omits the replay. |
| Original GPU controller | CorbanuCore/corbanu-index-operator at `e871ca6`. The historical controller imports code from the original host’s filesystem. Its operator tools cover acquisition, questions and stop-file teardown. [Controller and runner](https://github.com/CorbanuCore/corbanu-index-operator/tree/e871ca6ddd5e39acde01e76c085f5b87a65b0f51/ops/governance_questions) |

After installing the Task Node checkout’s dependencies, use Node 24 and Python 3 from the repository root.

```sh
node scripts/governance-replay-smoke.mjs --fixture entry-001
TASKNODE_GOVERNANCE_REPLAY=1 npm run build
```

The test deployment uses Docker Compose project `tasknode-governance-replay-test` and web image `tasknode-governance-test:f77ff8b`. The active Compose file and Caddyfile are in `/home/postfiat/outputs/governance-replay-test/d2cdabd/`. The newer `f77ff8b/` directory holds the chat browser test and the previous gateway and Compose configurations. The gateway strips credentials and permits selected reads. Testing authenticated write actions will require a deployment that preserves the operator’s verified session.

```sh
cd /home/postfiat/outputs/governance-replay-test/d2cdabd
docker compose ps
python3 verify-browser.py
python3 ../f77ff8b/verify.py
```

## What the next engineer should build

1. **Qualify the runner.** Package the pinned patched DeepInfer runtime and `deepseek-ai/DeepSeek-V4.1-Flash-1017` at revision `1bae0e1088993b9b82de08f59de5be5a34e42170`. Check the offline vectors, then reproduce historical run 18 on two separate Vast hosts with four B200 GPUs each. Verify matching tokens, output bytes and receipts, and qualify the structured answer on both hosts. The spec proposes $150 per cycle, two hours and $600 per rolling 30 days. Project funding for qualification still needs confirmation. [Qualification procedure](http://100.89.219.44:18971/#release-0-make-the-runner-portable)
2. **Bind the controls to the operator.** Only the authenticated stable Task Node account for `goodalexander` may ask, follow up, start or stop. Show the frozen packet, quote, expiry and cap before spending. Preserve each contributor’s attribution in the packet. Ordinary messages, mentions and evidence submissions confer no invocation rights. Persist the turn, run and idempotency key so a double-click or reconnect cannot buy a second pair.
3. **Show the rental in the originating thread.** Publish observed transitions from requested through partial acquisition, leased, initializing, running, verifying and releasing. Keep confirmed host counts and costs visible. Deliver updates while the operator is offline and restore the timeline on reconnect. Publish a new answer only after its receipts and evidence pass verification.
4. **Prove shutdown before enabling paid chat runs.** Give `goodalexander` a **Stop GPU run** control from the moment the start is accepted. Fence new work and reconcile any create already in flight. Automatic teardown also runs on completion, failure, deadline or budget exhaustion. Show **Released** only after Vast confirms every owned instance is absent, then append the actual charge when billing is available.
5. **Exercise both roles.** Use separate operator and member sessions. Verify the member can watch initialization before an answer exists, receives 403 on direct start and stop requests, and can recover progress after reconnect. Stop during partial acquisition and loading, simulate a failed destroy, and confirm the thread shows the outstanding lease through cleanup. Production rollout and fresh TIH review of the revised spec are still pending. [Execution spec and release order](http://100.89.219.44:18971/#continuity-and-release-order)
