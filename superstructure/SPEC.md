# SuperStructure — specification, version 1

**Status:** draft for the founder's review. Nothing here is built. Choices that are the author's and not the founder's are collected in [section 15](#15-decisions-to-make).

**Replaces:** the archived `postfiatorg/superstructure` repository of January 2026. That repository described the organisation in prose: products, processes, standups. It held no state and no evidence, and it was last changed the day after it was created. Nothing is carried over from it.

---

## 1. What SuperStructure is

SuperStructure is one live map of what Post Fiat is doing. Each thing on the map has a **state**, the **evidence** behind that state, and a **history** of who did what to it.

It can be asked three questions at any moment:

1. **What is true right now?** Each object has a status and a one-sentence reason.
2. **How do we know?** Each status rests on checks that somebody ran. A status with no check in force behind it is shown as a claim, not as a fact.
3. **What happens next, and who does it?** Each object that needs work has an owner and a Task Node task.

One number sits on top: the **Post Fiat score**, from 0 to 100, computed from the map by a fixed rule.

### 1.1 What the founder asked for

| Requirement | Where it is met |
| --- | --- |
| Every element has a scored design document. | The `document_score` check, section 2.4. |
| Core primitives are formally verified. | The `proof` check, section 2.4. |
| The relationship between two elements is its own object. | Pairs, section 2.3. |
| A visual, replayable history, with people, repositories, documents and meetings. | Sections 2.5, 2.6 and 5.4. |
| The system proposes its own next actions. | Section 8. |
| One reproducible score from 0 to 100, which may fall as understanding improves. | Section 6. |
| It is visual first, so that meetings can be held on it. | Section 5, and STEP 1 of the build order. |
| It uses Post Fiat wallets, contributors and access as they are. | Sections 3 and 10. |
| Documents open inside Task Node. No hosted pages. | Section 5.2. |
| Agents have a clear guide and can see what other agents did. | Section 9. |
| It fits capital markets: NAVCoins, tickers, positions, profit. | Section 11. |

### 1.2 Why now

On 30 November and 1 December 2026 three faults were found in the Layer 1. The chain stopped when one validator went down. One validator could change any governance setting. The code could only create a chain with 1,000 PFT. Each fault was known somewhere: a line in a plan, a comment on a pull request, an agent's report. None was visible as state.

Four lessons from those two days are rules in this specification:

| What went wrong | Rule |
| --- | --- |
| A fix was reported as done when one path was fixed. | A status is a claim until a check supports it. |
| A pull request passed review and then changed. | A check covers one exact version. When the thing changes, the check expires. |
| A test passed at block 3 and the fault appeared at block 2,200. | A check records the conditions it ran under. |
| Two agents wrote to one branch without knowing. | Every action is in one shared log. An agent reads the log before it acts. |

### 1.3 What version 1 covers

Version 1 is narrow on purpose. It maps **one vertical, the Layer 1**, and it is STEPs 1 to 5 of the build order in section 13: the store and the map, the agent tools, the feeds, the score with next actions, and the timeline with meeting mode.

The other verticals, capital markets objects, sealed private storage and snapshots on chain are designed here so that nothing has to be redone. They are STEPs 6 and 7, after version 1.

It is built by coding agents working from this specification, through pull requests into Task Node that the founder or a developer reads.

---

## 2. The model

```mermaid
flowchart LR
    O[Object] -- has --> S[State]
    O -- joined by --> P[Pair]
    C[Check] -- supports --> S
    C -- supports --> P
    A[Action] -- changes --> O
    A -- appended to --> L[Log]
    L -- replayed gives --> M[Map at any revision]
    M -- scored as --> F[Post Fiat score]
```

### 2.1 Object

| Field | Meaning |
| --- | --- |
| `id` | `ss:<type>:<slug>`, for example `ss:component:l1-wallet-proxy`. This is an index key inside SuperStructure. It is not an identity. People, wallets and assets keep the identities they have (section 3). |
| `type` | One of the types in section 3. |
| `title` | A plain name. |
| `summary` | What it is, in one or two sentences. |
| `source` | The document that defines it. |
| `external` | Its identity elsewhere: wallet address, pull request, asset id, ticker. |
| `vertical` | The one vertical it is counted in. |
| `paths` | For a component: the files and folders that are its code. They are kept in `superstructure/paths.toml`. A merged change to that file is recorded in the log as an `amend`. |
| `depends_on` | The objects this one cannot work without. Set by a logged action. |
| `core` | `true` or `false`. A core component is one the chain's safety rests on. Set by a logged action. |
| `needs` | The kinds of check this object must have. Defaults come from its type (section 6.2). Changing the list is a logged action. |
| `conditions_required` | Optional. Minimums on a check's `conditions`, stated per kind of check: for example, for `test`, `height` at or above the live chain's, and for `field`, `machines` of 6. A check that does not meet the minimums for its kind is recorded and earns nothing. |
| `visibility` | `public`, `team` or `private`. See section 10. |
| `state` | See 2.2. |

### 2.2 State

| Field | Meaning |
| --- | --- |
| `status` | `green`, `yellow`, `red` or `grey`. |
| `evidence` | `solid`, `partial` or `hollow`. Computed, never typed in. |
| `reason` | One sentence. Required when yellow or red. |
| `reason_check` | Optional. The id of the check that shows the problem the reason describes. |
| `owner` | The contributor responsible for the next step. |
| `tasks` | The open Task Node task ids for this object. |
| `last_action_at`, `last_checked_at` | When anyone last acted on it, and when its newest check ran. |

- **Green:** it works.
- **Yellow:** it works with a known problem, or is at risk.
- **Red:** broken, blocked, or a P0.
- **Grey:** not started, or parked on purpose. Grey objects are not scored.

**Status is typed in. Evidence is computed.**

- A green is **solid** when every kind in `needs` has a passing check in force that meets `conditions_required`. It is **partial** when some do, and the marker names the missing kinds. It is **hollow** when none does.
- A yellow or red is **solid** when `reason_check` names a check in force on this target. Otherwise it is **hollow**.

A yellow can cite a failing check. A failing check turns its target red. A person may then move it to yellow with a `decide` action that says why the problem is tolerable for now.

A green can only be set while a passing check is in force. A hollow green therefore means every check it stood on has since expired: it worked once, and nobody has looked since. A hollow red reads as "someone says this is broken, and nobody has shown it". Both are different from a solid marker.

**A parent does not inherit a colour.** A vertical shows the count of its red, yellow and hollow objects, and its score. That way the top of the map moves when one of ten problems is fixed.

### 2.3 Pair

Two objects that work together form a pair, written {A, B}. A pair is unordered. It has its own state, its own checks and its own score.

A pair exists to hold faults that live between components. The validators and the wallet proxy each passed their own tests. The chain stopped because of how they depend on each other.

A pair is created on purpose, by an action. Other connections are plain fields and are not scored: an object's `vertical`, `owner` and `source`, the repository it lives in, and the pull requests that change it.

### 2.4 Check

A check is a record that someone verified something.

| Field | Meaning |
| --- | --- |
| `kind` | See below. |
| `target` | The object or pair checked. |
| `version` | The exact version checked: a commit, a document revision, a release, a block height. |
| `conditions` | Where and how it ran, as fields: `machines` (the count of separate machines), `height` (the block height reached), `release`, `fault_injected`, and free-text `notes`. One set meets or exceeds another when `machines` and `height` are equal or greater and `fault_injected` is the same. `release` and `notes` are never compared, so a repair shipped in a new release can clear an old failure. A field left out counts as not met. |
| `result` | `pass` or `fail`, and a number where the kind has one. |
| `evidence` | The raw output, or a link to it. |
| `by`, `at` | The actor who ran it, and when. |

| Kind | What it shows | Number recorded |
| --- | --- | --- |
| `document_score` | The design document is clear and complete. | The score from the Text Improvement Harness, Post Fiat's document scorer, with the model and run count. |
| `test` | The code does what a test says. | None. |
| `independent_read` | Someone other than the author read this version and left no open finding. | None. |
| `replay` | The change does not alter past blocks. | Blocks replayed. |
| `proof` | A stated property holds in a formal model. | `coverage`, from 0 to 1: the share of the real code path the model is tied to. The check states what is outside the model. |
| `field` | It works on separate real machines. | None. |
| `live` | A measured fact about a running system is inside a stated limit. | The measurement and the limit. |

A `test`, `independent_read`, `replay`, `field` or `live` check passes or fails. A `document_score` passes at 80 or above. A `proof` passes when the checker accepts it and its coverage is 0.5 or above. Below those lines the check is "below the line". It is not a failure and does not turn its target red. It earns its share of points, and it does not count toward a solid green.

**A check entered by hand is not trusted as given.** `field`, `proof` and `independent_read` checks are attached by a person or an agent, with conditions and coverage they report themselves. Such a check must carry its raw evidence. It earns points, and can clear a failing check, only after a second account has opened the evidence and recorded a `confirm` action on it. Until then it is shown as "awaiting confirmation". Checks attached by a feed need no confirmation.

Five rules:

1. **In force.** A check is in force from the moment it is attached until an `expire` action ends it. Only checks in force support a status or earn points.
2. **Expiry of a passing check.** It expires when the thing it covers changes (section 2.4.1), or when it passes the age set for its kind (section 7).
3. **Expiry of a failing check.** It never expires by age. It stays in force until a `correct` action withdraws it, or a newer check of the same kind on the same target passes under conditions that meet or exceed those of the failing check. A pass on one machine does not clear a failure on six.
4. **Failing.** A failing check sets its target red, by an automatic action. While a failing check is in force, nobody can set that target green, and it can be set yellow only by a `decide` action. When the last failing check ends, the system proposes a new status and a person sets it.
5. **Independent.** An `independent_read` counts only if it is made from a different Task Node account than the one that authored the version. Whether a read by an agent's account counts, or only a read by a person, is the founder's decision (section 15).

### 2.4.1 What each check covers

Only components, assets, positions and pairs are scored. Pull requests and documents are not scored themselves. They carry the evidence that components are scored on.

A component's **version** is the last commit on `main` that touched its `paths`. Which components a pull request touches is worked out from the files it changes and `superstructure/paths.toml`. It is not declared by the author. A changed file that belongs to no component is listed on the map as unplaced.

| Kind | In force for a component when | Expires when |
| --- | --- | --- |
| `test` | The test run on `main` at the component's version passed. `paths.toml` names each component's test files, and only those count for it. Its conditions are `machines` 1 and the `height` the test builds its chain to. | A new commit touches its paths. The next run attaches a new one. |
| `independent_read` | The last pull request merged into its paths, and every one before it back to the last one that was read in full, has a read by an account other than its author's. | A pull request merges into its paths without one. |
| `document_score` | Its `source` document has a score at its present revision. | The document is revised. |
| `replay` | The replay check passed at the component's version. | A new commit touches its paths. |
| `proof` | The model was checked, and the code paths it names are unchanged since. | Any named path changes. |
| `field` | It passed on the release the live machines run, under the stated conditions. | The live release changes, or by age. |
| `live` | The newest measurement is inside its limit. | By age. The probe attaches a new one. |

For an asset, an `independent_read` is a read, by an account other than the issuer's, of the reserve proof or issuance record the asset stands on now. It expires when that record changes.

For a pair, a `test` is a test that runs both ends together, and a `field` check is a run on real machines that exercises both. Either expires when either end's version changes.

### 2.5 Action

Every change to the map is an action. There are no silent edits.

| Verb | What it does |
| --- | --- |
| `create` | Adds an object or a pair. |
| `set_state` | Changes status or reason. |
| `assign` | Sets the owner. |
| `attach_check` | Records a check. |
| `confirm` | A second account states that it opened a hand-entered check's evidence and that the evidence shows what the check says. |
| `correct` | Marks an earlier check or action as wrong, with a reason. The original stays in the log. |
| `expire` | Ends a check, with the cause: a new version, or age. Made by the system. |
| `claim` / `release` | Says an actor is working on an object. After two hours without renewal the system releases it, as a logged action. |
| `open_task` / `close_task` | Ties a Task Node task to an object. |
| `decide` | Records a decision and the options that were considered. |
| `revise` | Points an object at a new version of its source. |
| `amend` | Changes a field other than state: `needs`, `core`, `depends_on`, `paths`, `conditions_required` or `visibility`. Records the old value, the new value and the reason. |
| `retire` | Removes an object or pair from the current map. Its history stays. |
| `note` | Adds a comment. |

Each action records the actor, the time, the target, what changed and why. The system is an actor like any other. Nothing changes on the map, by age or otherwise, without an action in the log, so a revision alone fixes the whole map and its score.

### 2.6 Log and revisions

The map is an append-only log of actions.

- Each action carries the hash of the action before it, so the log cannot be reordered or cut without it showing.
- Action *N* produces revision *N*.
- A **snapshot** is the whole map at a revision, as canonical JSON, with its hash.
- Any past revision can be opened and seen as it was. Two revisions can be compared.

- Appends are made one at a time, inside one database transaction that assigns the revision number. Two actors acting at once get two revisions, in the order they were committed.
- A private action's hash covers its content. Without access, replay skips the content and keeps the hash. Private objects are in no score, so both scores can still be recomputed.

This is the history of what was true. It is separate from the git history of any repository.

### 2.7 Decisions and meetings

A decision is an object. It records the question, the options, the choice, who chose, and when. It is created by a `decide` action and points at the objects it concerns.

A meeting is an object. It lists who attended, the objects discussed, the decisions made, and the transcript, which is a document. After a meeting the map is different, and the meeting is the recorded reason.

---

## 3. Object types

| Type | What it is | Identity it already has | Scored |
| --- | --- | --- | --- |
| `vertical` | A line of business. | Named by the founder. | Shows a rollup. |
| `component` | A part of a product. | The milestone pages in `postfiatl1v2`. | Yes |
| `document` | A specification, plan, prompt, handoff or transcript. | Task Node Docs id and revision. | No. It carries `document_score`. |
| `change` | A pull request. | Repository and number. | No. It carries `test` and `independent_read`. |
| `asset` | A NAVCoin, an NFT collection, PFT. | Asset or NFT id on the chain. | Yes |
| `position` | A holding or a trade. | The trading book's id. | Yes |
| pair | Two objects that work together. | Its two ends. | Yes |
| `repository` | A code repository. | GitHub. | No |
| `contributor` | A person or an agent. | Task Node account bound to a `pf…` wallet address. | No |
| `ticker` | A listed company. | Its Finance Hub symbol. | No |
| `decision` | A recorded choice by the founder or by an object's owner. | New. | No |
| `meeting` | A meeting and its transcript. | New. | No |

A status on a type that is not scored is optional. A contributor has no colour.

Signed records use the message protocol that already exists: the `pf.msg.v1` envelope and the `pf.ptr` pointer.

### The first five verticals

1. NAVCoins and trading profit and loss.
2. The Layer 1.
3. The Task Node and SuperStructure.
4. The GoodAlexander X account.
5. Affiliate profit and loss from trade recommendations.

Version 1 maps the second.

---

## 4. Where it lives

Inside Task Node, in a top-level `superstructure/` folder. Task Node is open source and already holds identity, tasks, documents, prompts and the Hive.

| Part | Where |
| --- | --- |
| This specification and the agent guide | `superstructure/` |
| Schemas for objects, pairs, checks and actions | `superstructure/schemas/` |
| The scoring rule as code, with test vectors | `superstructure/scoring/` |
| The store and the log | Task Node's database |
| The interface | The Hive Brain, the Task Node view of the Hive's shared knowledge (`src/features/hive/`) |
| The agent's tools | Task Node's existing agent connection, with `superstructure_*` tools |
| Documents | Task Node Docs, opened in place |

---

## 5. The interface

### 5.1 The map

The opening view. Verticals, each opening into its objects and pairs.

- **Layout.** Each vertical is a column. Each object is a small tile in its column, core components first, then worst first. A pair is a line between its two tiles, in the pair's status colour. A vertical can be folded to its counts and score. With every vertical folded, the whole of Post Fiat fits on one screen.
- **Colour means status and nothing else.** Everything else is monochrome.
- A solid marker has every needed check in force. A hollow marker is a claim. A partial marker names what is missing.
- Each object shows its title, its status, and the time since anyone acted on it.
- Each vertical shows its counts of red, yellow and hollow, and its score.
- The Post Fiat score sits in a corner, with its change since the last meeting.

### 5.2 The object panel

Selecting an object opens a panel beside the map. It answers, in order:

1. **What is it.** Title and summary.
2. **How is it.** Status, evidence (solid, partial or hollow), and the reason.
3. **How do we know.** Its checks, newest first. Each shows its version and conditions and opens its evidence. Missing and expired checks are listed as missing and expired.
4. **What is it based on.** Its source document, opened inside Task Node at the right revision.
5. **Who has it.** Owner, any current claim, and open tasks.
6. **What it is paired with.** Its pairs, and the components it depends on that have no pair yet.
7. **What happened.** Its actions, newest first.
8. **Share.** Sends a link. The receiver sees the object with their own access.

**The panel is also where a person acts.** A person with access can assign an owner, change the status and reason, attach a check, record a decision and open a task. Each is an action signed with their wallet.

### 5.3 The pair view

Selecting a pair shows its two objects side by side, and between them the pair's status, reason and checks.

### 5.4 The timeline

A slider under the map. Dragging it back shows the map as it was at that revision. Two points can be pinned to list what changed between them: which objects, who acted, and why.

### 5.5 Meeting mode

Starting a meeting:

1. Builds an agenda from the red, yellow and hollow objects that **every attendee can see**, worst first.
2. Shows each one full screen, with its reason and evidence.
3. Records a decision on the spot, with its options.
4. Attaches the transcript when the meeting ends.

### 5.6 The look and the bar

Minimal and monochrome. Dense where there is data and empty elsewhere. No decoration and no colour that is not a status.

Two measurable bars:

- The map opens in under two seconds.
- In a meeting, two people can reach the worst problem and its proof in under ten seconds.

---

## 6. The Post Fiat score

A number from 0 to 100. It measures **how much of the system has passing checks in force**. That is less than proof: a passing test at block 3 missed a fault at block 2,200. It is computed from recorded checks by fixed arithmetic. Computing it calls no model.

Two consequences are intended:

- **Finding a problem lowers the score.** A failing check turns its target red and caps it. A failing check on a pair halves both ends. A new pair that nobody has tested enters the average at 0. The system did not get worse. Less of it was checked than was thought.
- **A harder rule lowers the score.** Section 6.6.

### 6.1 The function

All scores inside the calculation are exact fractions from 0 to 1.

**Step 1. Base score.** For each scored object or pair *x*:

`base(x) = points earned / points needed`

*Points needed* is the sum over the kinds in `needs`. *Points earned* is the sum over those kinds that have a check in force that has not failed and that meets the object's `conditions_required`.

**Step 2. Caps.** Applied in this order:

| Fact | Then |
| --- | --- |
| Status is red. | `base` is at most 0.4. |
| Status is yellow or red, and there is no owner. | `base` is 0. |

A problem nobody owns counts for nothing. Assigning an owner is the first thing that raises it.

**Step 3. Pair factor.** For each scored object *x*:

- `factor(x) = 0.5` if any pair of *x* has a failing check in force.
- Otherwise `factor(x) = 1`.

So a connection shown to be broken halves both of its ends. An untested pair does not touch its ends. It costs through its own base of 0 in step 4. A passing check on a pair can only raise the score. For a pair itself, `factor = 1`.

**Step 4. The whole.**

`score = 100 × Σ weight(x) × base(x) × factor(x) / Σ weight(x)`

The sum runs over every scored object and pair that is not grey. `weight(x)` is the weight of its vertical. A pair across two verticals takes the mean of the two weights. The result is rounded once, to one decimal place, half up.

### 6.2 Points and default needs

| Kind | Points | Earned |
| --- | ---: | --- |
| `document_score` | 20 | 20 × recorded score ÷ 100 |
| `test` | 15 | all, on a pass |
| `independent_read` | 15 | all, on a pass |
| `replay` | 10 | all, on a pass |
| `proof` | 20 | 20 × recorded `coverage` |
| `field` | 20 | all, on a pass |
| `live` | 20 | all, while the measurement is inside its limit |

| Type | Needs by default | Points needed |
| --- | --- | ---: |
| `component` | `document_score`, `test`, `independent_read`, `field` | 70 |
| `component` marked core | the same, plus `proof` and `replay` | 100 |
| `asset` | `live`, `independent_read` | 35 |
| `position` | `live` | 20 |
| pair | `test`, `field` | 35 |

The harness's number and the proof's coverage are recorded on the check when it is attached. The score uses the recorded number, so the arithmetic gives the same answer every time.

**Why these numbers.** `field` and `proof` carry the most points because every fault in section 1.2 was found on real machines or by reading for a property, after tests had passed. The red cap of 0.4 keeps a well-tested broken thing below a half-tested working one. The pair factor of 0.5 makes a broken connection cost as much as losing half of each end. They are first proposals. The test vectors make it cheap to try others against the same map (decision 2).

### 6.3 A worked example

Made-up data, chosen to exercise every step. Three components and one pair, equal weights, no owners recorded.

| Object | Status | Needs | Passing checks in force | `base` | After caps | `factor` | Counts as |
| --- | --- | ---: | --- | ---: | ---: | ---: | ---: |
| A (core) | Green | 100 | `test` 15, `independent_read` 15 | 0.30 | 0.30 | 1 | 0.300 |
| B | Red | 70 | `test` 15, `independent_read` 15 | 0.43 | 0 | 0.5 | 0.000 |
| C | Yellow | 70 | `test` 15 | 0.21 | 0 | 0.5 | 0.000 |
| Pair {B, C} | Red | 35 | none passing; `field` failed | 0 | 0 | 1 | 0.000 |

`score = 100 × (0.300 + 0 + 0 + 0) ÷ 4 = 7.5`

Now assign owners to B, C and the pair. B is capped at 0.4 for being red. C keeps its 15/70. Both are halved by the failed pair:

`score = 100 × (0.300 + 0.4 × 0.5 + 15/70 × 0.5 + 0) ÷ 4 = 15.2`

Now the pair's `field` test passes on real machines, the pair is set yellow, and B and C are no longer halved. The pair earns 20 of 35:

`score = 100 × (0.300 + 0.4 + 15/70 + 20/35) ÷ 4 = 37.1`

These three calculations are the first test vectors in `superstructure/scoring/`.

### 6.4 Two scores

There are exactly two, and each is labelled:

- The **public score** uses only public objects, public pairs and the checks on them, in every step including the pair factor. Anyone can recompute it.
- The **team score** uses public and team objects in the same way. Anyone with team access can recompute it.

A pair is as restricted as its more restricted end. Private objects are in neither score, so no score can reveal one. That is a blind spot, and it is shown: the team view carries a count of open private problems beside the score.

### 6.5 What the score can be gamed by

The score can be raised without making anything better, in ten ways:

1. Cutting an object's `needs`.
2. Removing its `core` mark.
3. Setting it grey.
4. Retiring it.
5. Splitting one object into many green ones.
6. Recording a high `coverage` on a proof.
7. Removing files from a component's `paths`, so that changes to them expire nothing.
8. Making an object private, which takes it out of both scores.
9. Moving a red to yellow, which lifts the 0.4 cap.
10. Never recording a file, a dependency or a pair that exists in fact.

The first nine are logged actions. The map lists every action of those nine kinds since the last meeting in one view, so they are seen at the next one. The tenth leaves no trace. Three lists make it visible: changed files that belong to no component, each component's entries in `depends_on` that have no pair, and every component whose `depends_on` is empty. The founder decides whether the first four require his confirmation (section 15).

### 6.6 Rule versions

The rule has a version number. Every score is stored with the version that produced it.

A better model or a harder review finds faults that were always there. Under a stricter version, the same snapshot scores lower. The interface shows which version a number came from and can show one snapshot under two versions.

---

## 7. How the map stays current

A map entered by hand goes out of date. Each kind of change has a named source.

| What changes | How SuperStructure learns | What it does |
| --- | --- | --- |
| A pull request gets a new commit. | GitHub webhook. | Expires the reads on that pull request. |
| A pull request merges. | GitHub webhook. | Works out the components touched from `paths.toml` and applies section 2.4.1 to each. |
| Tests finish on `main`. | GitHub webhook. | Attaches a `test` check to each component at that commit. |
| A document gets a new revision. | Task Node Docs. | Expires its `document_score`. |
| A live measurement moves. | A scheduled probe, one per `live` check. | Attaches a new `live` check. |
| A release is cut or validators move to it. | The release tooling. | Expires passing `field` checks on the old release. |
| A `field` test, a read, or a proof is done. | By hand, by the actor who did it. | That actor attaches the check. |

Proposed ages after which a passing check expires even if nothing changed: `live`, one day. `field`, thirty days. All others, only when the version changes.

A webhook can be missed. Once a day the system compares the map with GitHub and Task Node Docs and logs any action it should have taken.

---

## 8. Next actions

SuperStructure proposes work. Version 1 uses fixed rules, in this order of priority:

| Priority | Condition | Proposed action |
| ---: | --- | --- |
| 1 | A red object has no owner. | Assign one. |
| 2 | A failing check has no open task. | Open the task. |
| 3 | A status is hollow. | Run the missing check. |
| 4 | A merged change has no `independent_read`. | Read it. |
| 5 | A pair has no checks. | Test the pair. |
| 6 | A component has a `test` and no `field` check. | Test it on real machines. |
| 7 | A decision has no task following from it. | Open the task. |
| 8 | A component's `document_score` is below 80. | Revise the document. |

Inside one priority, proposals are ordered by how much each would raise the score if its check passed. An accepted proposal becomes a Task Node task. "Worst first", wherever this document uses it, means red, then yellow, then hollow green, and inside each the lowest counted score first. A later version may let a model propose actions. Its proposals pass through the same order and the same acceptance.

---

## 9. Agents

The guide is `superstructure/AGENTS.md`. Its rules:

1. **Read before acting.** Fetch the object, its checks, any claim on it, and the last actions on it.
2. **Claim it.** One writer at a time. Release it when you stop.
3. **Never set green without a check.** Attach the check, then set the status.
4. **Say what was not exercised.** A test on one machine is a `test`. It is not a `field` check.
5. **A check covers one version.** If you change the thing, run its checks again.
6. **Record the founder's decisions as decisions.** Never record your own choice as his.
7. **Leave the next step.** When you stop, the object has an owner and an open task, or it is solid green.

**Who an agent is.** An actor is a Task Node account, a client name (Claude Code, Antigravity, Codex), and a **session id** issued when the session connects. Two sessions under one account are two actors in the log. That is what lets one agent see what another did. Independence of a read is decided by account, not by session (section 2.4, rule 5). A claim is renewed by claiming again.

| Tool | Does |
| --- | --- |
| `superstructure_get` | Reads an object, its state, checks, claim and recent actions. |
| `superstructure_list` | Lists objects by vertical, status, owner or evidence. |
| `superstructure_log` | Reads what every actor has done since a given revision. |
| `superstructure_act` | Performs one action from section 2.5, including `claim` and `release`. |
| `superstructure_next` | Returns the ranked next actions. Arrives with STEP 4. |

---

## 10. Identity and access

Identity is the wallet. A person signs with their wallet. An agent's action is tied to its account and session by Task Node. It is authenticated by the connection and is not a wallet signature. The log records which of the two each action is.

| Visibility | Who sees it |
| --- | --- |
| `public` | Anyone. |
| `team` | Any contributor with a team role in Task Node. The default for a new object. |
| `private` | Named contributors only. |

Rules:

- **An object you cannot see does not exist for you.** It is not drawn and not counted in any rollup you see, except in the bare count of open private problems beside the team score (section 6.4). Private objects are in no score.
- **A pair may be private while its ends are not.** That is how an unpublished fault between two components is recorded. It stays out of both scores until it is published or fixed.
- **An open security problem that is not already published is private until fixed.**
- **Meeting mode shows only what every attendee can see.**
- **Trading objects follow the Finance Hub's information barriers.**
- **Making an object public is an action,** by its owner.
- **A private action is in the log for everyone as a hash only.** The chain of hashes stays whole, and those with access see the content.

Who may do what:

| Action | Who |
| --- | --- |
| Attach a check, confirm another account's check, add a note, claim, create a pair, set red, move a green or grey to yellow | Any team contributor, person or agent. |
| Set green | Any team contributor. The store refuses it unless a passing check is in force and no failing check is. |
| Assign an owner to an object that has none, open a task | Any team contributor. |
| Change the owner, close a task | The current owner, or the founder. |
| Cut `needs`, remove `core`, set grey, retire, change `paths`, make private | The owner. See decision 5. |
| Move a red to yellow | A person, by a `decide` action. |
| Record a decision | The founder, or the object's owner. An agent records one only as "decided by" a named person. |

---

## 11. Capital markets

Post Fiat works in capital markets, and the map must be able to hold a trading business as well as a software one. This section fixes the types so that the Layer 1 work in version 1 does not have to be redone. It is built at STEP 6.

```mermaid
flowchart LR
    T[Tickers] -- covered by --> C[Contributors]
    C -- do --> K[Tasks]
    K -- produce --> R[Research]
    R -- guides --> P[Positions]
    P -- make --> N[Profit]
    N -- pays for --> I[Inference]
    I -- runs --> K
```

- A **ticker** points at the contributors who cover it and the documents written about it.
- A **position** has a live state: size, profit and loss, and distance to its risk limit. Its checks are `live` checks read from the venue.
- A **NAVCoin** is an asset. Its `live` check is its reserve proof against its supply.
- **Profit and inference cost** are recorded per vertical, so the map shows what each line of work earns and spends.

SuperStructure shows these. It does not place trades or move funds.

---

## 12. The first map

The Layer 1 as recorded on 1 December 2026: ten components and one pair. Each component has the default `needs` unless marked. Every fact in it is already published in the public `postfiatl1v2` repository, in its milestone pages and handoffs.

Each core row requires that a `test` builds its chain to the live chain's height or above, and that a `field` check uses six or more separate machines.

The feeds do not exist yet. The checks below were entered by hand from pull requests and handoffs, with the conditions those sources state. None has been confirmed by a second account. The scores below count them as if confirmed; counted strictly, the score of this map today is 0.

Three things are true of the whole table, and each is a next action:

- **No row has an owner or a task.** Assigning them is the first act of the first meeting. Until then every yellow and red row counts for 0.
- **No row has a `document_score` or a `proof`.** The Lean models merged in pull request #369 are not attached to any object. Attaching each, with a coverage figure, is open work.
- **Every row lacks a passing check for one or more of its `needs`.** The last column names them.

| Object | Status | Evidence | Reason | Checks in force: kind, result, conditions | No passing check for |
| --- | --- | --- | --- | --- | --- |
| Issuer key off the validators | Green | Partial | Removed from all six. | `field`, pass. Release `train-a-r9`. A search of all six live machines. | `document_score`, `test`, `independent_read` |
| Validator block production (core) | Red | Solid | The repair in #374 let the chain continue in 1 run of 4 with one validator off. | `field`, fail. `main` with #374. Six machines on three continents, one switched off. `test`, pass, one machine, height not recorded, so it earns nothing. | All six |
| Wallet proxy | Yellow | Hollow | It still starts every block. The founder decided the validators must do that themselves. | None. | All four |
| Pair: {Validator block production, Wallet proxy} | Red | Solid | With one validator off and the proxy idle, the chain stalled 12 times in 12. | `field`, fail. `main` on 1 December. Six machines on three continents, one switched off. | `test`, `field` |
| Skip a dead proposer (core) | Green | Partial | 1.14 s at block 3 and 1.25 s at block 3,000, on one machine. | `test`, pass. Pull request #387. One machine, at block 3,000, above the live height. `independent_read`, pass. | `document_score`, `field`, `proof`, `replay` |
| Live block time. `needs` adds `live`. | Red | Solid | 9 s and more per block. Cause not found. | `live`, fail. Release `train-a-r9`. Limit 2.0 s, the round time measured on the six test machines. | All five |
| Governance needs a quorum (core) | Yellow | Hollow | Repaired in #386. A repair for one key being counted twice is still open. | `test`, pass. Pull request #386. One machine, height not recorded, so it earns nothing. | All six |
| Supply of 100 billion | Yellow | Hollow | Merged in #391. Nobody but its author has read it. | `test`, pass. Pull request #391. | `document_score`, `independent_read`, `field` |
| Separate signer (core) | Yellow | Hollow | Merged in #364. No live validator uses it. | `test`, pass. Pull request #364. Height not recorded, so it earns nothing. | All six |
| The first block fixes the chain's identity (core) | Red | Hollow | Validator keys and opening balances are outside its hash. | None. Found by reading the code. | All six |
| One signature scheme | Yellow | Hollow | The chain accepts one scheme and has no way to change it. | None. Found by reading the code. | All four |

**The score of this map is 5.3.** Only the two green rows count: 20 of 70 and 30 of 100. The nine yellow and red rows have no owner and count for 0. With an owner on every row and nothing else changed it is 7.3, because "Supply of 100 billion" then counts its test, 15 of 70. The low number is the point: a great deal of Layer 1 work is merged, and very little of it has a check in force that this map can show.

Six of the eleven rows are hollow yellow or red. That is the honest state: the problems are believed, and nobody has yet written the test that shows each one.

The founder's own example is one more row of the same shape: the wallet, yellow, with a one-sentence reason for its latency, the measurement attached as a `live` check, and the document open beside it.

---

## 13. Build order

Each step is usable before the next begins.

**STEP 1. The store, the log, and the map.** Objects, pairs, checks, actions, revisions. The map and the object panel in the Hive Brain, with documents opening in place. A person can assign an owner, change a status and record a decision from the panel. The first map is loaded from section 12.
*Done when* the founder and a developer hold a meeting on the Layer 1 from it, open no other page, and leave with an owner on every yellow and red row.

**STEP 2. The agent tools.** `get`, `list`, `log`, `act`, with session ids and claims.
*Done when* two agent sessions work on two objects, each can list what the other did, and a second claim on a claimed object is refused.

**STEP 3. The feeds.** The sources in section 7.
*Done when* a new commit on a pull request expires its checks with no person acting, and a finished test run attaches a `test` check.

**STEP 4. The score and next actions.**
*Done when* the code reproduces the three numbers in section 6.3 and the two in section 12, an expired passing check lowers the score, a passing check on a pair raises it, and `superstructure_next` returns its proposals for the first map in priority order. Each of the eight rules has its own test vector.

**STEP 5. The timeline and meeting mode.**
*Done when* a meeting's decisions appear as actions, its transcript is attached, and the slider shows the map as it was before the meeting.

**Version 1 ends here.**

**STEP 6. The other four verticals, and capital markets objects** with live state.

**STEP 7. Sealed private objects and public snapshots on chain.** The hash of each public snapshot goes on chain, using the message protocol's pointer, so anyone can prove what the map said on a given day.

---

## 14. Out of scope for version 1

- Placing trades or moving funds.
- A model inside the score calculation.
- Training a model on the log. The log is shaped so that it can be done later.
- Replacing GitHub, Task Node Docs or the task system. SuperStructure points at them.

---

## 15. Decisions to make

These are the author's choices. The founder has not ruled on them. In each, the first option is the one written above.

1. **Where it lives.** Inside Task Node. Or a separate repository that Task Node reads.
2. **The points and caps in section 6, and the document bar of 80.** As written. Or the founder's own numbers.
3. **Weights.** Every vertical equal, and every object in a vertical equal. Or verticals weighted by money at stake, and core components counted double.
4. **Who counts as an independent reader.** Any account other than the author's, agent or person. Or a person only.
5. **Who may cut `needs`, remove `core`, set grey or retire.** The owner, logged and listed for the next meeting. Or only with the founder's confirmation.
6. **What an agent may set without a person confirming.** Red freely, yellow from green or grey, and green when no failing check is in force. Or every status change is confirmed by a person.
7. **Default visibility.** `team`. Or `public` for everything except open security problems.
8. **Expiry ages.** `live` one day, `field` thirty days, the rest on version change only. Or other ages.
9. **How often a public snapshot goes on chain.** Daily. Or at each meeting.
