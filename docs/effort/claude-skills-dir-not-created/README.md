# Effort — `.claude/skills` never created on a fresh project

- **Status:** ticket 01 done — the reported bug is fixed; ticket 02 open
- **Branch:** `fix/claude-skills-dir-not-created`
- **Started:** 2026-07-21

## The problem in one line

Installing skills into a brand-new project creates `.agents/` but never the
selected additional agent's directory, so Claude Code cannot see the skills — and
nothing warns you.

## Destination

Ship the fix: pre-create each selected additional agent's root directory before
installing, and verify after install that every ticked agent actually received
the skill.

## Read in this order

1. **[ADR 0001](adr/0001-pre-create-agent-dirs-before-install.md)** — the
   reproduction, the upstream root cause, and the seven decisions that fix the
   shape of the solution. Start here.
2. **[Spec 0001](spec.md)** — the same decisions turned into problem statement,
   user stories, implementation and testing decisions, and scope boundaries.
   Refines ADR decision 6.
3. **[Issues](issues/)** — two tracer-bullet tickets, in dependency order.

Vocabulary used throughout: [Glossary](../../glossary.md).

## Tickets

| #                                                        | Ticket                                     | Blocked by | Status         |
| -------------------------------------------------------- | ------------------------------------------ | ---------- | -------------- |
| [01](issues/01-precreate-agent-root-dirs.md)               | Pre-create agent root directories          | —          | done            |
| [02](issues/02-warn-when-skill-misses-a-selected-agent.md) | Warn when a skill misses a selected agent  | 01         | ready-for-agent |

Frontier: **02**. Ticket 01 closed the reported bug — a fresh project that ticks
Claude Code now gets `.claude/skills/<skill>`, verified end-to-end against the
real install path. Ticket 02 is what stops the same class of failure from ever
being silent again.

## How this effort was charted

`/grill-with-docs` produced the ADR and glossary. `/wayfinder` was then run and
**deliberately produced no map**: every remaining item was either already decided
or a slice of the build, so there was no fog to chart and a map would have been
ceremony. `/to-spec` and `/to-tickets` produced the spec and the two tickets.

## Known gaps, accepted

- No upstream issue filed against the `skills` CLI, where the real defect lives.
- The command copied with `Ctrl+Y` still carries the same latent bug when pasted
  into a clean project.

See the spec's **Out of Scope** section for the full list.
