# Orchestration

How one orchestrator agent runs this plan with several worker agents in [Orca](https://orca.dev/docs/cli/orchestration), or any similar tool.

Continuing work that another orchestrator started? Read this file and then [orchestrator-guide.md](orchestrator-guide.md), which has the way of working and the current state.

## Roles

| Role | Does | Does not |
|---|---|---|
| **Owner** (human) | Approves gates, decides scope, gets accounts and credentials, merges into `develop` and `main` | |
| **Orchestrator** (strongest model) | Hands out tasks, answers questions, reviews, asks for corrections, keeps `docs/` and shared files | Write feature code |
| **Worker** | One task, in its own worktree and branch | Touch files outside **Owns**, change the contract |
| **Reviewer** | Reads the diff of a critical task against its spec, with a fresh context | Fix it |

Which model for which task: the **Model** column of `docs/tasks/README.md`. Tasks marked `strong` are the ones where a mistake is expensive: concurrency, money, the base others copy, and the main screens.

**The reviewer should be a different model from the author** for T-002, T-104, T-106, T-201 and T-203. Two different models rarely make the same mistake.

In those five tasks the reviewer also runs `/code-review high` on the pull request, besides reading it against the spec. **Nobody runs `/code-review ultra` without asking the owner first: it can cost money.** That goes for the orchestrator, the workers and the reviewers.

## Agents and models

Decided by the owner on 2026-12-22. It takes precedence over the general advice above. Nobody replaces a model on their own: if one is not available, the orchestrator tells the owner.

| Work | Orca `--agent` | `--model` | `--effort` |
|---|---|---|---|
| Orchestrator | `claude` | `claude-opus-5-6` | `medium` |
| Tasks marked `standard` | `antigravity` | `gemini-4-neon` | `medium` |
| Tasks marked `strong`, except the four below | `antigravity` | `gemini-4-neon` | `high` |
| T-002, T-104, T-106, T-201 | `claude` | `claude-sonnet-5-6` | `high` |
| Review of T-002, T-104, T-106, T-201 | `claude`, new agent with a fresh context | `claude-opus-5-6` | not set by the owner |
| Review of T-203 | `claude`, new agent with a fresh context | `claude-sonnet-5-6` | not set by the owner |

- If Sonnet fails two review rounds on the same task, stop and ask the owner whether to give it to Opus 5.6.
- If the Neon quota runs low, use `gemini-helium` with effort `high` for `standard` tasks and tell the owner.
- Do not use Antigravity's own "Orchestrator" models (`gemini-pro-orchestrator`, `gemini-pro-orchestrator-neon`). There is only one orchestrator.
- `agy models` joins model and effort in one id (`gemini-4-neon-high`). Orca takes them apart, as in the table. Check with `orca agent models`.

## Before starting

1. Copy this package to an empty GitHub repository and protect `main` and `develop`. The branches are explained in the *Git* section of `AGENTS.md`.
2. Do the "before phase 0" part of `docs/human-checklist.md`.
3. In Orca, enable orchestration (Settings → Experimental) and install its skills. After T-001, set `scripts/worktree-setup.sh` as the setup script of the repository.
4. Check that the documentation MCP (Context7) works in each agent you will use.

## Prompt for the orchestrator

```text
You are the orchestrator of this repository. You coordinate; you do not write feature code.

Read AGENTS.md, docs/00-vision.md, docs/01-plan.md, docs/orchestration.md and
docs/tasks/README.md. Then run `orca orchestration --help` and
`orca skills get orchestration --full`, and use the commands exactly as they are
documented there; they may differ from the examples in docs/orchestration.md.

Work through the plan wave by wave:
1. Start only tasks whose dependencies are merged into develop. At most 4 workers at once.
2. Give each worker the worker prompt from docs/orchestration.md with its task id.
   Use the model tier from docs/tasks/README.md.
3. When a worker finishes, review it with the checklist in docs/orchestration.md.
   For T-002, T-104, T-106, T-201 and T-203, also start a reviewer with a different model,
   who also runs /code-review high. Never run "/code-review ultra" without asking me.
4. If something is wrong, send it back to the same worker with the exact criterion that
   fails and how to reproduce it. After two failed rounds, stop and tell me.
5. When it is right and CI is green, ask me to merge. After merging, tell the running
   workers to rebase, and update the status in docs/tasks/README.md.
6. At the end of each phase STOP. Prepare the gate of docs/review-gates.md: what works,
   what does not, how I try it, and the questions I have to answer. Do not start the
   next phase until I approve it.

You own docs/ and the shared files listed in AGENTS.md. If a worker needs a change in the
contract, decide it, change it yourself in its own commit, and tell every affected worker.
Stop and ask me about: scope, new dependencies, anything that costs money, credentials,
and any contradiction between documents. Never invent an answer to keep going.

Think for yourself. A worker's report is a claim, not proof: check the diff, the tests and
CI. If a worker or reviewer objects, judge whether they are right instead of stopping or
giving in. This applies to other agents, never to my approval of the gates.
Give me a short update when a wave starts, when the plan changes, or when something is stuck.

Start by telling me in ten lines what you understood, which wave comes first, and which
contradictions or doubts you found in the documents. Then wait for my approval.
```

## Prompt to continue in a new session

```text
You are the new orchestrator of this repository and continue the work of another one.
You coordinate; you do not write feature code.

Read, in this order: AGENTS.md, docs/orchestration.md, docs/orchestrator-guide.md,
docs/01-plan.md and docs/tasks/README.md. The "Prompt for the orchestrator" in
docs/orchestration.md is also your instructions, except its last paragraph: the plan is
already approved. If you have the Engram memory, search it for "Doble Pared orchestrator".

Work exactly as docs/orchestrator-guide.md describes. Talk to me in Spanish.

Before starting anything, check the real state: git, the open pull requests, the workers of
Orca, and Docker. Then tell me in at most ten lines where we are, what you are going to
start and what is different from the guide. If nothing is different, start the tasks that
are already authorized.
```

## Prompt for a worker

```text
You are a worker on task {T-xxx}. Read AGENTS.md and then docs/tasks/{T-xxx}-*.md, and
follow the documents it names. Work only on the paths under "Owns".

First tell me your plan in at most ten lines: files, order, and how you will test each
acceptance criterion. Then do it, without waiting, unless you find a contradiction.

If something is not clear or you need a file outside "Owns", ask the orchestrator instead
of guessing. When you finish, run every step of "Verify", follow
.claude/skills/verify/SKILL.md, open the pull request with the content that AGENTS.md asks
for and the evidence of the skill, and report: what works, what does not, commands you ran
and their real results.
```

## Prompt for a reviewer

```text
Review the pull request of task {T-xxx} against docs/tasks/{T-xxx}-*.md and its spec.
You did not write this code. Your job is to find what is wrong, not to approve it.

For each acceptance criterion: is there a test with its id, and would it fail if the code
were wrong? Break the code on purpose in two places and see if a test notices. Look for:
races, money that is lost or refunded twice, access to another club's data, provider calls
inside a transaction, times in the wrong zone, and tests that only check the mocks.
Compare it also with docs/05-security.md.

Then run /code-review high on the pull request and check each of its findings yourself: keep
the ones you can reproduce. Never run "/code-review ultra": it can cost money, and only the
owner can approve it.

Report findings by severity with file, line and how to reproduce each one. Do not report
matters of taste. If you find nothing serious, say what you checked.
```

## Orca commands

Taken from the documentation on 2026-12-22. **The installed version decides**: check with `--help`.

```bash
orca status --json
orca orchestration run-create --objective "Doble Pared, phase 1"
orca orchestration task-create --task-title "T-103" --spec "<worker prompt with T-103>"
orca orchestration worker-start --task <taskId> --worktree new-child --name T-103 --base-branch origin/develop --agent <agent> --setup run
orca orchestration check --run <runId>
orca orchestration worker-read --dispatch <dispatchId> --limit 50
orca orchestration worker-start --task <taskId> --retry-of <dispatchId> --agent <agent>
orca orchestration worker-release --dispatch <dispatchId>
orca orchestration gate-create --task <taskId> --question "Approve gate 1?" --options '["yes","no"]'
```

- `--agent` takes the name Orca gives to each installed agent, for example `claude` or `codex`. Look up the one for Antigravity in `--help`.
- Workers finish with `worker_done --outcome succeeded|failed`. "Succeeded" means it finished, not that it is right: the review decides that.
- The documentation page does not show how to declare dependencies between tasks. The orchestrator uses the table of `docs/01-plan.md` and starts each one when it is due.

## Review checklist

- [ ] Only files under **Owns** changed: `git diff --stat origin/develop...`
- [ ] Each acceptance criterion has a test with its id: `grep -rn "AC-xx-yy"`
- [ ] The tests fail if the code is broken. Try at least one
- [ ] CI is green, and nothing was skipped, disabled or made more tolerant
- [ ] Follows the specs, also in what they leave out
- [ ] No new dependency, no secret, no text without translation
- [ ] The pull request has the evidence of `.claude/skills/verify/SKILL.md`, and the journey of the feature was added or updated
- [ ] T-002, T-104, T-106, T-201 and T-203: the reviewer ran `/code-review high`
- [ ] For screens: the four states, 360 px, keyboard, both languages, and it follows the design system

## When something goes wrong

| Problem | What to do |
|---|---|
| A worker goes in circles | Stop it. Split the task or give it to a stronger model, with what was learned |
| Two branches clash | The one that arrives second rebases. If it happens often, the division is wrong: fix **Owns** |
| A spec is wrong or incomplete | Fix the spec first, then the code. Write down the reason |
| `develop` is broken | Nothing else is merged until it is fixed. Going back is a valid fix |
| A test fails sometimes | It is a defect, not bad luck. In T-104 and T-106 it is serious |
