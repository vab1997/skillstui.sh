# 02 — Warn when a skill does not reach a selected agent

**What to build:** A developer installs skills with several additional agents
ticked. If a skill installs canonically but never lands in one of those agents'
directories, its row in the install panel shows a warning naming exactly which
agents did not receive it — visually distinct from a hard failure — and the
completion summary counts warned skills separately so the installed count never
overstates what landed.

This makes the failure mode that caused the original bug visible at install time,
in the tool that caused it, rather than surfacing days later as a missing skill in
another application. It is the durable half of the fix: ticket 01 fixes today's
bug, this makes the *next* silent skip impossible to miss.

Verification must never cry wolf. skillsTUI derives the on-disk skill name and
checks the canonical and agent paths **under that same derived name**:

| Canonical entry | Agent entry | Meaning                           | Action |
| --------------- | ----------- | --------------------------------- | ------ |
| missing         | —           | name derivation was wrong         | silent |
| present         | present     | linked correctly                  | silent |
| present         | missing     | gate skipped this agent — the bug | warn   |

If the derived name is wrong, the canonical path is missing too and the check
stays silent, so a wrong guess can never produce a false warning. Note this
supersedes ADR 0001's suggestion to read the canonical name back after install —
that does not survive the panel's concurrent installs, since a new canonical entry
cannot be attributed to a particular skill.

Context: [Spec 0001](../spec.md),
[ADR 0001](../adr/0001-pre-create-agent-dirs-before-install.md).

**Blocked by:** 01 — Pre-create agent root directories before installing.

**Status:** done

- [x] The shared UI utils module exposes a function returning the agents that did not receive a given skill; an empty result means fully verified.
- [x] The function uses the agent's full skills directory from `hint`, not the root segment used for directory creation.
- [x] The on-disk name derivation mirrors the CLI's normaliser: lowercase, non-`[a-z0-9._]` runs collapsed to `-`, leading and trailing `.`/`-` stripped, truncated to 255 characters.
- [x] Canonical present and agent present reports nothing.
- [x] Canonical present and agent missing reports that agent.
- [x] Canonical missing reports nothing, regardless of the agent's state.
- [x] With several agents and only some missing, exactly the missing ones are reported.
- [x] A skill name requiring normalisation resolves to the right on-disk name.
- [x] The install panel's per-skill state gains a warning status carrying the display labels of the agents that missed out.
- [x] The warning status is reached only when the install itself reported success and verification returned a non-empty set.
- [x] A failed install stays failed and keeps its existing extracted error message; verification never runs on it and never upgrades or downgrades a real failure.
- [x] The warning row is rendered distinctly from both success and failure, and names the affected agents.
- [x] The completion summary counts warned skills separately from installed and failed.
- [x] Tests live in the existing utils test file, assert on real directories in a temporary directory, and mock no filesystem module. There is one test per row of the truth table.
- [x] The install panel component itself is not tested — no new test seam is opened.
- [x] `bun test` and `bun run typecheck` pass in the TUI package.
