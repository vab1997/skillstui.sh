# Glossary

Domain terms used across skillsTUI and the `skills` CLI it drives.

## Agent

An AI coding tool that can consume skills (Claude Code, Cursor, Windsurf, …).
Identified by an `Agent.value` string (`claude-code`) passed to the CLI as `-a`.

## Universal agent

An agent whose skills directory is the canonical `.agents/skills`. Listed in
`UNIVERSAL_AGENTS` and always passed as explicit `-a` flags, to stop the CLI from
auto-detecting agents the user did not ask for. Universal agents get the real
skill files, not symlinks.

## Additional agent

An agent with its own skills directory (`.claude/skills`, `.windsurf/skills`, …).
Listed in `ADDITIONAL_AGENTS`, opt-in via the agent selector. Its directory
receives a **symlink** back to the canonical copy.

## Canonical directory

`.agents/skills/<skill>` — where the CLI writes the actual skill files. Every
additional agent's directory points here.

## Agent root directory

The first path segment of an agent's skills directory: `.claude` for
`.claude/skills`. This is the path the CLI's existence gate tests, and the path
skillsTUI pre-creates. See [ADR 0001](effort/claude-skills-dir-not-created/adr/0001-pre-create-agent-dirs-before-install.md).

## `hint`

The field on `Agent` holding the agent's skills directory (`.claude/skills/`).
Shown in the selector UI, and — since ADR 0001 — also the source of truth for
which directory to pre-create. Verified to match the CLI's internal `skillsDir`
for all additional agents.

## Existence gate

The upstream check in the `skills` CLI that skips creating an additional agent's
symlink when that agent's root directory does not already exist. The cause of the
"only `.agents` is created" bug. See [ADR 0001](effort/claude-skills-dir-not-created/adr/0001-pre-create-agent-dirs-before-install.md).

## Skipped install

A CLI result carrying both `success: true` and `skipped: true` — nothing was
installed for that agent, but the process still exits `0`. Indistinguishable from
a real success in the CLI's output, which is why the bug went unnoticed.

## `sanitizeName`

The CLI's skill-name normaliser: lowercase, non-`[a-z0-9._]` runs collapsed to
`-`, leading/trailing `.`/`-` stripped, truncated to 255 chars. Determines the
on-disk directory name, so post-install verification must mirror it.
