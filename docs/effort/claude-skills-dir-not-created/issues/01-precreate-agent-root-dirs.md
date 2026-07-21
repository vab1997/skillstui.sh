# 01 — Pre-create agent root directories before installing

**What to build:** In a brand-new project with nothing but scaffolding, a
developer ticks Claude Code in the agent selector, picks skills, and installs.
Afterwards `.claude/skills/<skill>` exists and Claude Code finds the skills on
next launch. The same holds for every additional agent the developer ticked —
Windsurf, Droid, OpenClaw, any of them — not just Claude Code.

skillsTUI achieves this by creating each selected additional agent's root
directory before it installs anything, so the `skills` CLI's existence gate is
satisfied and the symlinks get created. Nothing is created for agents the
developer did not tick. Universal agents are untouched — they write to the
canonical directory directly and were never affected.

Context: [Spec 0001](../spec.md),
[ADR 0001](../adr/0001-pre-create-agent-dirs-before-install.md).

**Blocked by:** None — can start immediately.

**Status:** done

- [x] The shared UI utils module exposes a pure function mapping agents to their agent root directories, deduplicated, with no filesystem access.
- [x] The root directory is derived from the agent's `hint` — the first path segment — and no second list of paths is introduced.
- [x] The derivation is correct for OpenClaw, whose whole skills directory is a single segment, without a special case.
- [x] The derivation is correct for a hypothetical agent whose skills directory is nested more than one level deep.
- [x] The shared UI utils module exposes a function that creates those directories recursively, accepting the working directory as a parameter so tests can point it at a temporary directory.
- [x] Directory creation is idempotent — an existing directory and its contents are left untouched.
- [x] Nothing is created when the developer ticked no additional agents.
- [x] The install panel calls the creation function exactly once, before any install worker starts — not per skill and not per worker.
- [x] Only additional agents are passed; universal agents are excluded.
- [x] A failure to create a directory does not abort the install; the install proceeds.
- [x] A short comment at the call site names the upstream existence gate and points at ADR 0001, so the seemingly redundant directory creation is not deleted by a future cleanup.
- [x] Tests live in the existing utils test file, assert on real directories in a temporary directory, and mock no filesystem module. The test file establishes its own temporary-directory harness including cleanup.
- [x] Manual verification: the original reproduction is re-run in a fresh temporary project containing only a `package.json`, using the exact command the install panel spawns, and `.claude/skills/<skill>` exists afterwards.
- [x] `bun test` and `bun run typecheck` pass in the TUI package.
