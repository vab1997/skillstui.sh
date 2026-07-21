# Efforts

One folder per chunk of work — a bug fix, a feature, a migration. Everything a
planning session produces for that work lives together in its folder, so the
reasoning behind a change is findable months later without digging through chat
logs or commit messages.

Planning artifacts stay **local markdown**. Nothing is published to GitHub
issues.

## Layout

```
docs/effort/<effort-name>/
├── README.md      index: status, destination, reading order, ticket table
├── adr/           architecture decision records for this effort
├── spec.md        the spec (PRD) — problem, user stories, decisions, scope
└── issues/        tracer-bullet tickets, NN-slug.md, in dependency order
```

Not every effort needs every part. A small one may be an ADR and two tickets; a
large one may accumulate several ADRs and a wayfinder map.

`<effort-name>` matches the branch the work happens on, minus the `fix/` or
`feat/` prefix, so folder and branch are obviously the same effort.

## What goes where

| Artifact           | Produced by         | Lands in                    |
| ------------------ | ------------------- | --------------------------- |
| ADR, glossary edits | `/grill-with-docs`  | `adr/`, `../glossary.md`    |
| Wayfinder map       | `/wayfinder`        | `map.md` in the effort folder |
| Spec / PRD          | `/to-spec`          | `spec.md`                   |
| Tickets             | `/to-tickets`       | `issues/NN-slug.md`         |

The **glossary** is deliberately not per-effort. It lives at `docs/glossary.md`
because its vocabulary is shared across efforts, and burying it inside one would
hide it from the next.

## Efforts

- [`claude-skills-dir-not-created`](claude-skills-dir-not-created/) — `.claude/skills`
  never created on a fresh project, so Claude Code cannot see installed skills.
  Specified, not yet implemented.
