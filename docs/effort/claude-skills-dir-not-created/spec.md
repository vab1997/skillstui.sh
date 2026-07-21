# Spec 0001 — Pre-create agent root directories and verify installs

- **Status:** ready-for-agent
- **Date:** 2026-07-21
- **Branch:** `fix/claude-skills-dir-not-created`
- **Decision record:** [ADR 0001](adr/0001-pre-create-agent-dirs-before-install.md)
- **Vocabulary:** [Glossary](../../glossary.md)

> **Tracker note.** No issue tracker is configured for this repo and `gh` is not
> authenticated, so this spec is published as a repo document alongside the ADRs
> rather than as a tracker issue. The `ready-for-agent` triage label is recorded
> in the Status field above.

## Problem Statement

A developer starts a brand-new project — nothing but scaffolding, no agent
directories yet — opens skillsTUI, searches for the skills they need, ticks
**Claude Code** in the agent selector, and hits install. The TUI reports every
skill installed successfully.

They then open Claude Code, try to invoke one of those skills, and it isn't
there. Nothing failed, nothing warned, no error appeared. The skills were written
to the canonical directory, but the `.claude/skills` directory an additional
agent reads from was never created, so Claude Code cannot see them.

The developer has no way to tell this happened from inside skillsTUI. The only
symptom is a missing skill in a different tool, at a later time, with nothing
connecting it back to the install.

This is not specific to Claude Code — every additional agent behaves the same
way. Universal agents are unaffected, which is why `.agents` always appears and
the developer's chosen agent directory never does.

## Solution

skillsTUI creates each selected additional agent's root directory before it
installs anything, so the underlying CLI's existence gate is satisfied and the
symlinks get created. The developer's project ends up with `.claude/skills`
populated, exactly as ticking Claude Code implied.

Because the gate is upstream and could move, skillsTUI also checks its own work.
After each skill installs, it confirms the skill actually landed in every
additional agent directory the developer ticked. When one is missing, the skill's
row in the install panel shows a warning naming the agents that didn't receive
it — so a silent skip becomes visible immediately, in the tool that caused it,
instead of surfacing days later as a missing skill in another application.

## User Stories

1. As a developer starting a new project from bare scaffolding, I want the skills I install to appear in Claude Code, so that I can invoke them right after installing without extra setup.
2. As a developer, I want ticking an agent in the selector to actually create that agent's directory, so that the checkbox means what it appears to mean.
3. As a developer who ticked Claude Code, I want `.claude/skills` to exist after install, so that Claude Code discovers the skills on next launch.
4. As a developer who ticked Windsurf, Cursor, or any other additional agent, I want the same guarantee, so that the fix isn't limited to one agent I happened to test.
5. As a developer who ticked several additional agents at once, I want every one of their directories created, so that I don't have to install repeatedly to catch stragglers.
6. As a developer who ticked no additional agents, I want no extra directories created in my project, so that skillsTUI never litters a project with folders I didn't ask for.
7. As a developer working in a project that already has `.claude/`, I want the install to behave exactly as it does today, so that the fix is invisible when it isn't needed.
8. As a developer whose project already contains a `skills/` directory, I want skillsTUI to leave it alone, so that pre-existing project structure is never disturbed.
9. As a developer who ticked OpenClaw, I want its `skills/` directory created at the project root, so that OpenClaw finds the skills where it actually looks.
10. As a developer installing several skills at once, I want the directory preparation to happen once up front, so that the concurrent installs don't race each other on the same directories.
11. As a developer, I want a skill that installed correctly everywhere to be shown as a clean success, so that the panel's green ticks stay trustworthy.
12. As a developer, I want a skill that installed canonically but failed to reach one of my agents to be shown as a warning, so that I learn about it at install time rather than through a missing skill later.
13. As a developer seeing a warning, I want it to name which agents did not receive the skill, so that I know exactly what to check without guessing.
14. As a developer, I want a warning to be visually distinct from a hard failure, so that I can tell "installed but not linked everywhere" apart from "did not install".
15. As a developer, I want the summary line to account for warned skills, so that the final count doesn't overstate success.
16. As a developer, I want the verification to stay silent when skillsTUI cannot reliably determine the on-disk skill name, so that I never chase a warning about an install that actually worked.
17. As a developer, I want verification to never turn a successful install into a failure, so that a check gone wrong cannot block my workflow.
18. As a developer, I want a genuine install failure to keep showing its existing error message, so that this change doesn't obscure errors that already reported well.
19. As a developer on Windows, I want the same directory preparation, so that the fix isn't silently macOS/Linux-only.
20. As a developer, I want directory creation to be idempotent, so that re-running an install on an existing project is safe.
21. As a maintainer, I want the directory derived from the agent definitions already in the codebase, so that there is no second list of paths to keep in sync.
22. As a maintainer, I want the derivation to keep working for agents whose skills directory is nested more than one level deep, so that adding such an agent later doesn't quietly break the fix.
23. As a maintainer, I want the workaround to become inert once the upstream gate is fixed, so that removing it later is optional rather than urgent.
24. As a maintainer, I want the behaviour covered by tests at a single seam, so that the fix is verifiable without driving the terminal UI.
25. As a maintainer, I want the tests to exercise real directories rather than mocked filesystem calls, so that they catch the actual behaviour this bug is about.
26. As a maintainer reading the code later, I want a comment pointing at the ADR, so that the reason for a seemingly redundant `mkdir` is discoverable.

## Implementation Decisions

### Modules

- **`ui/agents`** — unchanged. Its `hint` field becomes load-bearing: it was
  verified to match the CLI's internal skills directory for all 31 additional
  agents, and is now the single source of truth for which directory to create.
- **`ui/utils`** — the single seam. Gains the three functions below. Chosen over
  a new module because it already houses the pure install-command helpers and
  already has a test file; the skill's guidance prefers an existing seam.
- **`InstallPanel`** — orchestration only. Calls into `ui/utils` and renders the
  result. No new logic lives here.

### Two derivations from one `hint`

`hint` is a full skills directory (`.claude/skills/`). Two different pieces are
needed, and conflating them is the main correctness trap:

- **Preparation** needs the **agent root directory** — the first path segment
  (`.claude`). That is precisely what the upstream gate tests.
- **Verification** needs the **full skills directory** plus the skill name
  (`.claude/skills/<name>`).

OpenClaw is the edge that proves this out: its skills directory is `skills` — a
single segment — so its root directory and its full skills directory are the same
path. Both derivations collapse to the same answer for it, with no special case.

Agents with three-segment directories (`.tabnine/agent/skills`) exist upstream
but are not currently offered by skillsTUI. Both derivations remain correct if
one is added later.

### New functions on `ui/utils`

- `getAgentRootDirs(agents)` — pure. Maps agents to their root directories,
  deduplicated. No filesystem access, no `cwd` awareness.
- `ensureAgentDirs(agents, cwd)` — creates each root directory recursively.
  Idempotent; a directory that already exists is left untouched. `cwd` is a
  parameter, defaulting to the process working directory, so tests can point it
  at a temporary directory.
- `verifyAgentInstall(skill, agents, cwd)` — returns the agents that did not
  receive the skill. Empty result means fully verified.

### Preparation runs once, before the workers

`ensureAgentDirs` is called a single time with the full set of selected
additional agents, before any install worker starts. Not per-skill and not
per-worker: the install panel runs five workers concurrently against the same
directories, and doing it once up front removes the race entirely. Universal
agents are never passed — they write to the canonical directory directly and are
unaffected by the gate.

### Verification compares canonical against agent, under the same derived name

This refines ADR decision 6. The ADR flagged the risk of reconstructing the
on-disk directory name: the CLI names it from the *fetched* skill's own metadata,
while skillsTUI only holds the registry name, so a naive existence check could
warn about a successful install. The ADR's suggested mitigation — read the
canonical name back after install — does not survive concurrency: with five
workers writing to the canonical directory at once, a new entry cannot be
attributed to a particular skill.

The mechanism adopted instead needs no attribution. Derive the name once, then
check **both** paths under that same derived name:

| Canonical entry | Agent entry | Meaning                              | Action  |
| --------------- | ----------- | ------------------------------------ | ------- |
| missing         | —           | name derivation was wrong            | silent  |
| present         | present     | linked correctly                     | silent  |
| present         | missing     | gate skipped this agent — the bug    | warn    |

If the derived name is wrong, the canonical path is missing too, and the check
stays silent — the false-positive class the ADR was worried about is eliminated
by construction rather than by careful naming. The name derivation itself mirrors
the CLI's normaliser: lowercase, non-`[a-z0-9._]` runs collapsed to `-`, leading
and trailing `.`/`-` stripped, truncated to 255 characters.

### Install panel state

`SkillState` gains a fourth status alongside `pending`, `installing`, `success`
and `failed`: a **warning** state carrying the display labels of the agents that
did not receive the skill.

- Reached only when the underlying install reported success *and* verification
  returned a non-empty set.
- A failed install stays failed and keeps its existing extracted error message —
  verification never runs on it and never downgrades or upgrades a real failure.
- Rendered distinctly from both success and failure, naming the affected agents.
- The completion summary counts warned skills separately, so the installed count
  never overstates what actually landed.

### Failure handling

Directory preparation is best-effort. If creating a directory throws — a
permissions problem, a read-only checkout — the install proceeds regardless. The
outcome in that case is the current behaviour plus a warning at the end, which is
strictly better than blocking the install.

### Code comment

The `mkdir` reads as redundant to anyone who doesn't know about the upstream
gate, and is an obvious deletion candidate during a future cleanup. It carries a
short comment naming the gate and pointing at ADR 0001.

## Testing Decisions

### What makes a good test here

Tests assert observable outcomes — which directories exist on disk, which agents
a verification reports as missing — not the calls made to get there. No mocking
of filesystem modules: the bug being fixed *is* filesystem behaviour, and a
mocked `mkdir` would have passed happily against the broken code. This follows
existing prior art in the repo, where the install-panel test runs real
subprocesses rather than stubbing the spawn layer.

### Seam

One seam: `ui/utils`, covered by the existing utils test file. The install panel
component is not tested. It retains presentation logic — the fourth status, its
rendering, and the summary arithmetic that now counts warned skills — but that
arithmetic is untested today for the installed and failed counts too, and testing
an Ink component would open a new seam for no gain. All decision logic worth
testing moves into `ui/utils`.

### Coverage

**`getAgentRootDirs`** — pure, no setup:

- derives the root from a standard dotted skills directory
- derives the root for OpenClaw, whose whole directory is a single segment
- deduplicates agents that share a root directory
- returns nothing for an empty agent set
- handles a hypothetical three-segment skills directory

**`ensureAgentDirs`** — against a temporary directory:

- creates the root directory for a single selected agent
- creates roots for several selected agents in one call
- leaves an existing directory and its contents untouched
- creates nothing when no additional agents are selected
- is idempotent across repeated calls

**`verifyAgentInstall`** — against a hand-built temporary tree, one test per row
of the truth table:

- canonical present, agent present → reports nothing
- canonical present, agent missing → reports that agent
- canonical missing → reports nothing, regardless of agent state
- several agents, only some missing → reports exactly the missing ones
- a skill name requiring normalisation resolves to the right on-disk name

### Prior art

- `__tests__/utils.test.ts` — pure-function assertions, the model for
  `getAgentRootDirs`.
- `__tests__/install-panel.test.ts` — real side effects, no mocks. It establishes
  the philosophy for the two filesystem-touching functions, but it spawns
  subprocesses; there is no existing temporary-directory harness. The implementer
  establishes one, including cleanup.

### Out-of-band verification

Before the change is considered done, the original reproduction is re-run: a
fresh temporary project containing only a `package.json`, the exact command the
install panel spawns, and an assertion that `.claude/skills/<skill>` exists
afterwards. This is a manual check, not an automated test — it depends on the
network and on `npx`, and the developer explicitly declined a network-dependent
integration test.

## Out of Scope

- **Filing an upstream issue or PR** against the `skills` CLI. The asymmetric
  gate is the real defect, but this effort fixes skillsTUI only.
- **Fixing the copied command.** `Ctrl+Y` produces a command that carries the
  same latent bug when pasted into a clean project. Deliberately left alone to
  keep the displayed command readable.
- **Automated integration tests** that run a real `skills add` over the network.
- **Universal agent handling.** Unaffected by the gate; not touched.
- **Reimplementing symlink creation.** skillsTUI prepares directories and checks
  results; it never creates symlinks itself, and never duplicates the CLI's path,
  junction, or copy-fallback logic.
- **Global installs.** skillsTUI only performs project-local installs.
- **Backfilling existing projects** whose earlier installs already lost their
  symlinks. Re-running the install fixes them; no migration is provided.

## Further Notes

- The workaround becomes a no-op once upstream adds the missing exception: it
  will create a directory the CLI would have created anyway. Removal is optional.
- The verification is the durable half of this change. The `mkdir` fixes today's
  bug; the check is what makes the *next* silent skip visible instead of
  invisible.
- `hint` was chosen as the source of truth because it was verified against the
  CLI's own table. If skillsTUI ever adds an agent whose `hint` is wrong, both
  the display and the fix are wrong together — a single point of failure, which
  is preferable to two lists disagreeing silently.
