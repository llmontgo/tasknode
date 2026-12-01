# SuperStructure: guide for agents

This applies to any agent connected to Task Node: Claude Code, Antigravity, Codex. The full model is in [SPEC.md](SPEC.md).

## The rules

1. **Read before acting.** Fetch the object, its checks, any claim on it, and the last actions on it by anyone. Another agent may already be on it.
2. **Claim it.** Record that you are working on an object before you start, and release it when you stop. One writer at a time. A claim lapses after two hours unless you claim again.
3. **Never set green without a check.** Attach the check, with its raw evidence and its conditions, then set the state.
4. **Say what was not exercised.** A test on one machine is a `test`. It is not a `field` check on real machines.
5. **A check covers one version.** If you change the thing, its checks expire. Run them again.
6. **Confirm with a second account.** Any check attached by an actor carries its raw evidence and earns points (and clears a failing check) only after a second Task Node account records a `confirm` action on it. Same-account confirmation is refused. Only `independent_read` attached by the reader, `acceptance` attached by the named user, and feed-attached checks (`test`, `replay`, `live`) need no confirmation.
7. **Record the founder's decisions as decisions.** If the founder chose something, record a `decide` action with the options and name the person who decided. Never record your own choice as his.
8. **Leave the next step.** When you stop, the object has an owner and an open task, or it is solid green.

## The tools

| Tool | Does | Build step |
| --- | --- | --- |
| `superstructure_get` | Reads an object, its state, checks, claim, recent actions and source document. | STEP 2 |
| `superstructure_list` | Lists objects by vertical, type, status, owner, evidence or actionable state. | STEP 2 |
| `superstructure_log` | Reads what every actor has done since a given revision. | STEP 2 |
| `superstructure_act` | Performs one action from section 2.5, including `claim`, `release`, `attach_check` and `confirm`. | STEP 2 |
| `superstructure_next` | Returns the ranked next actions, for everyone or for one contributor. | STEP 4 |
| `superstructure_score` | Returns the public or operator score, coverage and breakdown, at any revision and rule version. | STEP 4 |

## The loop

1. `superstructure_log`: what has every actor done since you last looked.
2. `superstructure_next` (or `superstructure_list` before STEP 4): pick work for your vertical.
3. `superstructure_get`: read the object, its checks, its claim and its source document.
4. `superstructure_act` with `claim`: mark it as yours.
5. Do the work, as a Task Node task.
6. `superstructure_act`: attach the check (using `expect_revision`), have a second account confirm it when section 3.4 requires confirmation (before setting green if clearing a failing check), set the state, then `release`.

## Until the tools exist

The build order is section 14 of [SPEC.md](SPEC.md). `superstructure_get`, `superstructure_list`, `superstructure_log` and `superstructure_act` arrive in STEP 2; `superstructure_next` and `superstructure_score` arrive in STEP 4. Until then, follow rules 3 to 8 in pull requests and handoffs: state the exact version, the conditions, the raw output, and what was not run.
