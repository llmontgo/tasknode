# SuperStructure: guide for agents

This applies to any agent connected to Task Node: Claude Code, Antigravity, Codex. The full model is in [SPEC.md](SPEC.md).

## The rules

1. **Read before acting.** Fetch the object, its checks, and the last actions on it by anyone. Another agent may already be on it.
2. **Claim it.** Record that you are working on an object before you start, and release it when you stop. One writer at a time. A claim lapses after two hours unless you claim again.
3. **Never set green without a check.** Attach the check, with its raw evidence and its conditions, then set the state.
4. **Say what was not exercised.** "Passed on one machine" is recorded as exactly that. It is not a check on real machines.
5. **A check covers one version.** If you change the thing, its checks are stale. Run them again.
6. **Record decisions as decisions.** If the founder chose something, record a `decide` action with the options. Never record your own choice as his.
7. **Leave the next step.** When you stop, the object has an owner and an open task, or it is solid green.

## The loop

1. `superstructure_log`: what has every actor done since you last looked.
2. `superstructure_next`: the ranked next actions for your vertical.
3. `superstructure_get`: read the object you will work on.
4. `superstructure_act` with `claim`: mark it as yours.
5. Do the work, as a Task Node task.
6. `superstructure_act`: attach the check, set the state, then `release`.

## Until the tools exist

The tools are STEP 2 of the build order, and `superstructure_next` arrives with STEP 4. Until then, follow rules 3 to 7 in pull requests and handoffs: state the exact version, the conditions, the raw output, and what was not run.
