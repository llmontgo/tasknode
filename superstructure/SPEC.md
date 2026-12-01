# SuperStructure — specification, version 1

**Status:** draft for the founder's review. Nothing here is built. Choices that are the author's and not the founder's are collected in [Decisions to make](#14-decisions-to-make).

**Supersedes:** the archived `postfiatorg/superstructure` repository of January 2026 (process documents and a local Flask reader). Nothing is carried over from it.

---

## 1. What SuperStructure is

SuperStructure is one live map of everything Post Fiat is doing: every product, component, document, repository, asset and person, each with a **state**, the **evidence** behind that state, and a **history** of who did what to it.

It is not a wiki, a slide deck or a project board. Those describe a system. SuperStructure holds the system's state and can be asked three questions at any moment:

1. **What is true right now?** Each object is green, yellow or red, with a one-sentence reason and a link to the proof.
2. **How do we know?** Each claim rests on a check that somebody ran: a document score, a Lean proof, a test on real machines, an independent read.
3. **What should happen next, and who does it?** Each object that needs work has an owner and a Task Node task.

One number sits on top: the **Post Fiat score**, from 0 to 100. It is computed from the map, and anyone can recompute it.

### Why now

On 30 November and 1 December 2026 the L1 team found, in two days, that the chain stopped when one validator went down, that one validator could change any governance setting, and that the code could only create a chain with 1,000 PFT. All of it was "known" somewhere: a line in a plan, a comment on a pull request, an agent's report. None of it was visible as state. The founder learned of the supply problem by accident while fixing something else.

Four lessons from those two days are built into this specification as rules:

| What went wrong | Rule in SuperStructure |
| --- | --- |
| A fix was reported as done when only one path was fixed. | A state is a claim. A claim with no check behind it is shown as **unverified**, never as green. |
| A pull request passed review, then changed. | A check covers one exact version. When the thing changes, the check goes **stale**. |
| The chain could skip a dead proposer in a test of three blocks, and not at block 2,200. | A check records the conditions it ran under. "On one machine" and "on six machines in three continents" are different checks. |
| Two agents wrote to the same branch without knowing. | Every action is in one shared log. An agent reads the log before it acts. |

---

## 2. The model

Eight kinds of thing. Everything in SuperStructure is one of these.

```mermaid
flowchart LR
    O[Object] -- has --> S[State]
    O -- joined by --> L[Link]
    L -- is itself an --> O
    C[Check] -- supports --> S
    A[Action] -- by an Actor --> O
    A -- produces --> R[Revision]
    R -- scored as --> P[Post Fiat score]
    M[Meeting] -- records --> A
```

### 2.1 Object

Anything worth tracking. Every object has:

| Field | Meaning |
| --- | --- |
| `id` | `ss:<type>:<slug>`, for example `ss:component:l1-wallet-proxy`. Never reused. |
| `type` | One of the types in [section 3](#3-object-types). |
| `title` | A plain name. |
| `summary` | One or two sentences. What it is, not how it is doing. |
| `source` | The document this object is defined by. Opens inside Task Node. |
| `external` | Its identity elsewhere: wallet address, Task Node account, pull request, asset id, ticker. |
| `visibility` | `public`, `team` or `private`. See [section 9](#9-identity-and-access). |
| `state` | See 2.2. |

### 2.2 State

The difference between SuperStructure and a document. Every object has exactly one current state:

| Field | Meaning |
| --- | --- |
| `status` | `green`, `yellow`, `red`, or `grey`. |
| `reason` | One sentence. **Required** when yellow or red. |
| `evidence` | Links to the checks that support the status. |
| `verified` | `true` only if every check in `evidence` is current. Otherwise the status is shown hollow. |
| `actionable` | Whether something can be done now. |
| `owner` | The contributor responsible for the next step. |
| `task_ids` | The Task Node tasks open against this object. |
| `last_action_at` | When anyone last acted on it. |
| `last_checked_at` | When its newest check was run. |
| `revision` | The revision this state belongs to. |

The four statuses mean:

- **Green:** works, and a current check says so.
- **Yellow:** works with a known problem, or is at risk. Someone owns it.
- **Red:** broken, blocked, or a P0. Someone owns it.
- **Grey:** not started, or parked on purpose.

A parent's status is never better than its worst child's, unless a person overrides it and gives a reason.

### 2.3 Link

A typed connection between two objects.

| Link | Example |
| --- | --- |
| `part_of` | The wallet proxy is part of the Layer 1. |
| `depends_on` | Outside validators depend on the chain surviving one validator down. |
| `defined_by` | A component is defined by a specification document. |
| `implemented_in` | A component is implemented in a repository. |
| `changed_by` | A component is changed by a pull request. |
| `owned_by` | A component is owned by a contributor. |
| `funds` | Trading profit funds inference. |
| `covers` | A ticker is covered by a contributor. |

**A link is also an object.** The pair {A, B} has its own state, its own checks and its own score. This is how SuperStructure handles the faults that live between components, which is where every serious fault of the last two days was found: the proxy and the validators, the signer and fast payments, the wallet and the chain's rounding rule.

### 2.4 Check

A recorded act of verification. A check never says "this is fine". It says who checked what, how, under which conditions, and what came out.

| Field | Meaning |
| --- | --- |
| `kind` | See the table below. |
| `target` | The object or link checked. |
| `version` | The exact version checked: a commit, a document revision, a block height. |
| `conditions` | Where and how it ran. |
| `result` | `pass`, `fail`, or a number. |
| `evidence` | The raw output or a link to it. Never a summary alone. |
| `by` | The actor who ran it. |
| `at` | When. |

| Kind | What it proves | Example |
| --- | --- | --- |
| `document_score` | A design document is clear and complete, as scored by the Text Improvement Harness. | Scaling milestone: 85.3 over three runs. |
| `proof` | A stated property holds in a formal model. | Lean: no two blocks final at one height, with up to f faulty validators. |
| `test` | Code does what a test says. | GitHub checks on a commit. |
| `replay` | A change does not alter the past. | All 2,252 blocks replayed to the same state. |
| `field` | It works on real machines. | Six machines, three continents, one switched off: 12 stalls in 12. |
| `independent_read` | Someone who did not write it read it and found nothing open. | Second reader on a pull request. |
| `live` | A measured fact about a running system. | Median block round on the live chain. |

Two rules:

1. **A check goes stale** when its target's version changes, or after an age set per kind. A stale check no longer supports a green status.
2. **A `proof` check states what the model covers and what it does not.** A proof about a hand-written model is not a proof about the code, and SuperStructure never displays it as one.

### 2.5 Action

Everything that changes SuperStructure is an action. There are no silent edits.

| Verb | What it does |
| --- | --- |
| `create` | Adds an object or a link. |
| `set_state` | Changes status, reason, owner or actionable. |
| `attach_check` | Records a check. |
| `assign` | Names an owner. |
| `open_task` / `close_task` | Ties a Task Node task to an object. |
| `decide` | Records a decision, with the options considered. |
| `revise` | Points an object at a new version of its source document. |
| `note` | Adds a comment. |

Each action records the actor, the time, the object, what changed, and why.

### 2.6 Revision

SuperStructure is an append-only log of actions. The map at any moment is that log replayed up to that moment.

- Each action produces revision *N* + 1.
- A **snapshot** is the whole map at a revision, written as canonical JSON and hashed.
- Any past revision can be opened and looked at exactly as it was.
- Two revisions can be compared: what changed state, who did it, and why.

This is the revision history the vision asks for. It is not the git history of a repository. It is the history of what was true.

### 2.7 Meeting

A meeting is an object.

- It lists who attended and which objects were discussed.
- Its transcript is a document attached to it.
- Every decision made in it is a `decide` action, linked to the meeting.
- Every follow-up is a task, linked to the object it concerns.

After the meeting, the map is different, and the meeting is the recorded reason.

### 2.8 Post Fiat score

One number from 0 to 100. See [section 6](#6-the-post-fiat-score).

---

## 3. Object types

Version 1 uses types that already exist in Post Fiat, so nothing has to be invented or migrated.

| Type | What it is | Already defined in |
| --- | --- | --- |
| `vertical` | A line of business. | The founder's list, below. |
| `component` | A part of a product. | The big-milestone pillars. |
| `document` | A specification, plan, handoff or transcript. | Task Node Docs. |
| `prompt` | A prompt in the registry. | Task Node Prompts. |
| `repository` | A code repository. | GitHub. |
| `change` | A pull request. | GitHub. |
| `contributor` | A person or an agent. | Task Node account, wallet address, Hive identity. |
| `task` | A unit of work. | Task Node task lifecycle (`proposed`, `accepted`, `submitted`, `rewarded`, and so on). |
| `asset` | A NAVCoin, an NFT collection, PFT. | The chain's asset and NFT records. |
| `ticker` | A listed company. | Finance Hub. |
| `position` | A holding or a trade. | The trading books. |
| `risk` | A named problem, such as a P0. | The milestone pages. |
| `decision` | A choice the founder made. | The milestone decision tables. |
| `meeting` | A meeting and its transcript. | New. |

### The first five verticals

From the founder's user story:

1. **NAVCoins and trading profit and loss.**
2. **The Layer 1.**
3. **The Task Node and SuperStructure.**
4. **The GoodAlexander X account.**
5. **Affiliate profit and loss from trade recommendations.**

### Identifiers already in use

SuperStructure does not issue new identities. It points at the ones that exist.

| Thing | Identifier |
| --- | --- |
| A wallet | The `pf…` address on the chain. |
| A person | The Task Node account, bound to a wallet. |
| An agent | The Task Node account it is connected as, plus the client name (Claude Code, Antigravity, Codex). |
| A task | The Task Node task id. |
| A message or signed record | The message protocol's envelope (`pf.msg.v1`) and pointer (`pf.ptr` v5). |
| A document | Its Task Node Docs id and revision. |
| An asset | Its asset id on the chain. |
| An NFT | Its NFT id on the chain. |

---

## 4. Where it lives

**Inside Task Node**, in a top-level `superstructure/` folder. Task Node is already open source, already holds identity, tasks, documents, prompts and the Hive, and is where the founder and the agents already work.

| Part | Where |
| --- | --- |
| This specification and the agent guide | `superstructure/` |
| The schemas for objects, links, checks and actions | `superstructure/schemas/` |
| The scoring rules, as code and as test vectors | `superstructure/scoring/` |
| The store and the action log | Task Node's database |
| The interface | The Hive Brain view |
| The agent's tools | Task Node's existing agent connection, with new `superstructure_*` tools |
| Documents | Task Node Docs, opened in place |

The message protocol already defines signed envelopes and on-chain pointers. A snapshot of the public part of the map is published the same way: its hash goes on chain, so anyone can prove what the map said on a given day.

---

## 5. The interface

The interface lives in the Hive Brain. The founder should never need to host a page to understand his own project.

### 5.1 The map

The opening view. The five verticals, each opening into its components.

- **Colour means state and nothing else.** Everything is monochrome. Green, yellow and red appear only as status.
- A hollow marker means the status is unverified or its check is stale.
- Each node shows its title, its status, and how long since anyone acted on it.
- The Post Fiat score sits in the corner, with its change since the last meeting.

### 5.2 The object panel

Selecting any node opens a panel beside the map. It answers, in order:

1. **What is it.** Title and summary.
2. **How is it.** Status and the one-sentence reason.
3. **How do we know.** Its checks, newest first, each one opening its evidence.
4. **What is it based on.** Its source document, **opening inside Task Node**, at the right revision.
5. **Who has it and what is open.** Owner and tasks.
6. **What happened.** Its history, newest first.
7. **Share.** Send this object to a teammate, who sees it with the access they have.

### 5.3 The pair view

Selecting a link shows the two objects side by side and the state of the connection between them, with its own checks.

### 5.4 The timeline

A slider across the bottom. Dragging it back shows the map as it was. Two points can be pinned to see what changed between them.

### 5.5 Meeting mode

Starting a meeting does four things:

1. Builds an agenda from every red and yellow object the attendees own or depend on, worst first.
2. Shows each object full screen in turn, with its reason and its evidence.
3. Lets a decision be recorded on the spot, with the options that were considered.
4. Attaches the transcript when the meeting ends.

### 5.6 The look

Minimal and monochrome. Dense where there is data, empty everywhere else. No decoration, no illustration, no colour that is not a status. It should feel like an instrument, not a dashboard. The interface is judged on one test: in a meeting, can two people find the worst problem and the proof of it in under ten seconds.

---

## 6. The Post Fiat score

A number from 0 to 100 that says how sound the whole system is. It must be **reproducible**: the same snapshot and the same scoring rules always give the same number, and no model is called to compute it.

### 6.1 How it is built

**Step 1. Each object gets a score from its checks.**

Each kind of check contributes points, and an object's score is the points it has out of the points its type can have.

| Check | Points | Notes |
| --- | ---: | --- |
| `document_score` | up to 20 | The harness score, scaled. |
| `test` | 15 | |
| `independent_read` | 15 | With no open finding. |
| `replay` | 10 | Only for things that can change the past. |
| `proof` | up to 20 | Scaled by how much of the real code the model covers. |
| `field` | 20 | Real machines, stated conditions. |

A stale check contributes nothing. A failing check contributes nothing and sets the object red.

**Step 2. Caps.** Some facts limit a score whatever else is true.

| Fact | Object score is at most |
| --- | ---: |
| Status is red | 40 |
| Status is unverified | 60 |
| No owner while yellow or red | 50 |
| A `proof` that is about a model with no tie to the code | Proof points halved |

**Step 3. Each link gets a score the same way,** from the checks on the pair.

**Step 4. The whole.** The Post Fiat score is the weighted average of every object's score, where an object's score is first multiplied by the lowest score among its links. One bad connection drags down both ends.

Weights come from the vertical. The founder sets them.

### 6.2 Scoring versions

The rules themselves have a version number. Every score is stored with the version that produced it.

A better model, or a harder review, finds faults that were always there. Under a stricter version the same system scores lower. That is the system working: the score fell because understanding rose. The interface always shows which version a number came from, and can show the same snapshot under two versions.

### 6.3 What the score is for

It is not a grade. It is a search direction. The question it answers is: of everything that could be done next, what raises it most.

---

## 7. Next actions

SuperStructure proposes work. It does not wait to be asked.

Version 1 uses fixed rules, so every proposal can be explained:

| Condition | Proposed action |
| --- | --- |
| A red object has no owner. | Assign one. |
| A check is stale. | Run it again. |
| A change was merged without an independent read. | Read it. |
| An object is green on a `test` and has no `field` check, and outsiders will depend on it. | Test it on real machines. |
| A link has no checks. | Test the pair. |
| A decision is recorded and no task follows from it. | Open the task. |
| A document scores below the bar. | Revise it. |

Each proposal is ranked by how much it would raise the Post Fiat score, and becomes a Task Node task when accepted. Later versions can let a model propose actions; the model's proposals go through the same ranking and the same acceptance.

---

## 8. Agents

An agent connected to Task Node can read and advance SuperStructure. The guide for agents is `superstructure/AGENTS.md`. Its rules:

1. **Read before acting.** Fetch the object, its checks, and the last actions on it by anyone. Another agent may already be on it.
2. **Claim it.** Record that you are working on an object before you start. One writer at a time.
3. **Never set green without a check.** Attach the check, with its evidence and its conditions, then set the state.
4. **Say what was not exercised.** Every check carries its conditions. "Passed on one machine" is recorded as exactly that.
5. **A check covers one version.** If you change the thing, its checks are stale and must be run again.
6. **Record decisions as decisions.** If the founder chose something, record a `decide` action with the options. Never record your own choice as his.
7. **Leave the next step.** When you stop, the object has an owner and an open task, or it is green.

The tools:

| Tool | Does |
| --- | --- |
| `superstructure_get` | Reads an object, its state, checks and recent history. |
| `superstructure_list` | Lists objects by vertical, status, owner or staleness. |
| `superstructure_claim` | Marks an object as being worked on by this agent. |
| `superstructure_act` | Performs one action from section 2.5. |
| `superstructure_log` | Reads what every actor has done since a given revision. |
| `superstructure_next` | Returns the ranked next actions for an object or a vertical. |

Every action an agent takes is tied to the Task Node account it is connected as, and to the client it runs in. The log shows which agent did what, so agents know what other agents have done.

---

## 9. Identity and access

Identity is the wallet. Access follows the roles Task Node and the Hive already have.

| Visibility | Who sees it |
| --- | --- |
| `public` | Anyone. Published and anchored on chain. |
| `team` | Contributors with a role in that vertical. |
| `private` | Named contributors only. Stored sealed, using the message protocol's private mode. |

Rules:

- **Security problems are private until fixed.** The map shows that a private object exists and its status, not what it is.
- **Trading objects follow the Finance Hub's information barriers.** A contributor who covers a company does not see positions in it.
- **Every action is signed** by the account that made it. For a person that is a wallet signature. For an agent it is the agent's connection, bound to a Task Node account.
- **Sharing an object** shares a link. The receiver sees it with their own access.

---

## 10. Capital markets

SuperStructure's first home is capital markets, the area outside companies and governments.

The loop it has to hold:

```mermaid
flowchart LR
    T[Tickers] -- covered by --> C[Contributors]
    C -- do --> K[Tasks]
    K -- produce --> A[Alpha]
    A -- guides --> P[Positions]
    P -- make --> N[Profit]
    N -- buys --> I[Inference]
    I -- improves --> S[SuperStructure]
    S -- issues --> K
```

In the map this means:

- A **ticker** is an object. It links to the contributors who cover it and the documents written about it.
- A **position** is an object with a live state: size, profit and loss, risk. Its checks are `live` checks against the venue.
- A **NAVCoin** is an asset whose state includes its reserve proof and its pool.
- **Profit** is recorded per vertical, so the map shows what each line of work earns and what it costs in inference.

Version 1 defines these types and shows their state. It does not place trades.

---

## 11. The first map

Version 1 ships with one vertical fully mapped: the Layer 1, as it stood on 1 December 2026. It is the best-understood part of the system and the one with the most at stake.

| Object | Status | Reason | Evidence |
| --- | --- | --- | --- |
| Issuer key on validators | Green | Removed from all six validators. | Search of all six machines. |
| Chain survives one validator down | Red | Stalls 12 times in 12 when the wallet proxy has been idle. | Six machines, three continents. |
| Validators and wallet proxy (a pair) | Red | The chain cannot make a block without the proxy. | Same field test. |
| Skip a dead proposer at any height | Green | 1.14 s at block 3, 1.25 s at block 3,000. | Benchmark and two reads. |
| Block time on the live chain | Red | 9 to 18 s and rising. Cause not found. | Validator-1's own records. |
| Governance needs a quorum | Yellow | Fixed, but one key can still count twice. | Open repair. |
| Supply of 100 billion | Yellow | Merged without a second read. | No independent read. |
| Signature scheme | Yellow | One scheme, no way to change it. | Code. |
| First block pins the chain | Red | Validator keys and balances are not in its hash. | Code. |
| Separate signer | Yellow | Merged. No live validator uses it. | No field check. |

Every row is a real state with a real source. This is what the founder and the developer look at in their meeting, in place of a hosted page.

The founder's example, the wallet's latency, is one more row: **Wallet, yellow, "a transfer takes 4.5 s through the proxy against 2.0 s for the round itself", with the measurement attached and the document open beside it.**

---

## 12. Build order

Each step is usable before the next begins.

**STEP 1. The store and the log.** Objects, links, checks, actions, revisions, snapshots. The six agent tools. No interface.
*Done when* an agent can create the first map from section 11, change a state, and replay to any earlier revision.

**STEP 2. The map and the object panel.** In the Hive Brain. Documents open in place.
*Done when* the founder can hold a meeting on the Layer 1 from it without opening anything else.

**STEP 3. The score.** The rules as code, with test vectors.
*Done when* two people compute the same number from the same snapshot, and a stale check lowers it.

**STEP 4. Meeting mode and the timeline.**
*Done when* a meeting's decisions appear as actions and the transcript is attached to the meeting.

**STEP 5. Next actions.**
*Done when* the proposals for the Layer 1 match what a careful reader would list, and each one becomes a task.

**STEP 6. The other four verticals,** then capital markets objects with live state.

**STEP 7. Public snapshots on chain.**

---

## 13. Out of scope for version 1

- Placing trades or moving funds.
- A model that scores or decides. Scores come from recorded checks.
- Training a model on SuperStructure. The log is designed so that it can be done later.
- Replacing GitHub, Task Node Docs or the task system. SuperStructure points at them.

---

## 14. Decisions to make

The vision sets the direction. These are choices made in writing this specification that the founder has not ruled on. The first option in each is the one used above.

1. **Where it lives.** Inside Task Node, in `superstructure/`. Or a separate repository that Task Node reads.
2. **The check points in section 6.** The table of points and caps is a first proposal. The numbers are the founder's to set.
3. **Vertical weights** in the score. Equal to begin with, or weighted by money at stake.
4. **A parent is never better than its worst child.** Strict, as written. Or a parent can be yellow with one red child.
5. **What is public.** Everything about the Layer 1 except open security problems. Or `team` by default.
6. **How often a snapshot goes on chain.** Daily. Or at each meeting.
7. **Whether an agent may set a state without a person confirming.** Yes for yellow and red, and for green with a check attached. Or every state change is confirmed by a person.
8. **The stale age for each kind of check.** Not set here.
