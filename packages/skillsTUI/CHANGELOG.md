# Changelog

All notable changes to skillsTUI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.3.0] - 2026-07-21

### Fixed

- Skills installed into a fresh project never reached the selected additional agents — only `.agents/skills` was created, so ticking Claude Code left no `.claude/skills` and Claude Code could not see the skills. The `skills` CLI skips an additional agent's symlink when that agent's root directory does not already exist, and its GitHub-URL install path lacks the `claude-code` exception its local path has. skillsTUI now creates the root directory of every selected additional agent once, before the install workers start

### Added

- Post-install verification — after each successful install, skillsTUI checks the skill actually landed in every selected additional agent's directory
- `warning` install status — a skill that installed canonically but did not reach an agent now shows a distinct amber row naming the agents that missed out, instead of a green tick. The completion summary counts warned skills separately (`2 installed, 1 with warnings`) so the installed count never overstates what landed
- `getAgentRootDirs`, `ensureAgentDirs` and `verifyAgentInstall` utilities, derived from each agent's existing `hint` so there is no second list of directory paths to keep in sync

### Changed

- `CANONICAL_SKILLS_DIR` is now the single source of truth for `.agents/skills`; every universal agent's `hint` derives from it

## [0.2.13] - 2026-06-15

### Fixed

- `kimi-cli` agent value was wrong, which made the CLI reject the whole agent list and break every skill install — corrected to `kimi-code-cli`

## [0.2.12] - 2026-04-14

### Added

- `useTerminalHeight` hook — singleton resize listener on `process.stdout.rows`; skill list height adapts dynamically when font size or terminal window changes
- `calculateSkillListHeight` utility — pure function that clamps the skill list viewport between a minimum (5 lines) and maximum (30 lines / ~10 results); capped to prevent oversized lists from pushing the logo off-screen on large terminals
- `useMouseScroll` hook — parses SGR mouse scroll escape sequences from stdin for future mouse-driven list navigation

### Changed

- Removed alternate screen buffer (`\x1B[?1049h`) — the TUI now renders in the main terminal buffer, enabling native terminal scroll (mouse wheel, trackpad) so users can scroll up to see the logo and down to see the help bar, exactly like Claude Code
- Logo is now flush to the top of the terminal output — removed `paddingTop` from the outer layout box
- Skill list height is now responsive to terminal height instead of a hardcoded 30-line constant — reduces automatically on smaller/higher-DPI terminals
- Keyboard-navigation tests and store tests migrated from untracked files to committed test suite

### Fixed

- Logo disappearing when results load on large terminals — the skill list no longer grows unbounded; it is capped at 30 lines regardless of terminal height
- Title gap — blank lines above the ASCII logo removed

### Removed

- SGR mouse mode escape sequences (`\x1B[?1000h` / `\x1B[?1006h`) — not needed now that native terminal scroll is restored via main buffer rendering
- Viewport scroll via `Shift+Arrow` — removed; Node.js/readline does not reliably detect the `shift` modifier on arrow keys in Ghostty and Warp

## [0.2.11] - 2026-04-13

### Added

- `useTerminalWidth` hook — singleton resize listener on `process.stdout`; all components share a single `resize` event subscription instead of N independent ones

### Changed

- Replaced `fullscreen-ink` with manual alternate screen mode (`\x1B[?1049h`/`\x1B[?1049l`) + cursor hide/restore managed in `index.tsx` — eliminates post-search flash while keeping fullscreen rendering; contributed by [@milocai](https://github.com/milocai)
- Terminal width in `SkillCard` and `SelectionPanel` now reads from `useTerminalWidth()` instead of a static `process.stdout.columns` call — source column and selection text wrap update dynamically on resize
- Skill list keys changed to `${skill.id}-${index}` to guarantee uniqueness across re-renders

### Fixed

- Terminal layout corruption on resize — old output no longer overlaps new content after the terminal is resized; contributed by [@milocai](https://github.com/milocai)
- `MaxListenersExceededWarning` — reduced `process.stdout` resize listeners from N (one per `SkillCard` instance) to 1 via module-level singleton in `useTerminalWidth`

### Removed

- `fullscreen-ink` dependency

## [0.2.10] - 2026-04-11

### Changed

- Version bumped to 0.2.10 in `package.json`
- Added `homepage` and `repository` fields to `package.json` for better project visibility

## [0.2.9] - 2026-04-11

### Added

- Debounced search (500ms) — results appear automatically as you type, no Enter required; suggested by [@dcos96038](https://github.com/dcos96038)
- `useDebounceCallback` hook — reusable debounce primitive mirroring the `usehooks-ts` API
- `Divider` component (`divider.tsx`) — custom titled/plain horizontal rules replacing `ink-divider`
- Section dividers ("Skills", "Agents", "Selection") between layout panels in `App`
- Version string displayed in the subtitle line (read from `package.json` at runtime)
- Inline hint below search input when query is less than 2 characters
- `clampTextToLines` utility — responsive word-wrap with ellipsis truncation; used in `SelectionPanel`
- `[Shift+Tab] previous panel` added to help bar

### Changed

- Search placeholder updated to `type to search...`
- Minimum query length enforced at 2 characters (both debounce and Enter paths)
- Enter key now cancels any pending debounce timer and fires the search immediately
- `AgentSelector`, `SkillList`, and `SelectionPanel` borders/titles removed — sections are now separated by `Divider` components in `App`
- Selected skill names in `SelectionPanel` wrap responsively up to 3 lines (terminal width-aware)
- Empty-state messages in `SkillList` updated to match new search UX
- `handleSearch` renamed internally to `executeSearch`; `useSkillSearch` now returns both `handleSearch` and `debouncedSearch`

### Fixed

- Typo in ASCII logo (`██╗` → `██║` on the last filled row)

## [0.2.8] - 2026-04-09

### Added

- `lastQuery` state to track the most recent successfully executed search query

## [0.2.7] - 2026-04-09

### Changed

- Version bump following fullscreen integration stabilization

## [0.2.6] - 2026-04-09

### Added

- `fullscreen-ink` dependency for true fullscreen terminal rendering

## [0.2.5] - 2026-04-08

### Added

- Opt-in additional agents support documented in README

### Changed

- Code formatting improvements across UI components

## [0.2.4] - 2026-04-07

### Changed

- Help text formatting: replaced `{'Ctrl+C'}` JSX syntax with plain `[Ctrl+C]` brackets
- Vercel Analytics integrated into the marketing site

## [0.2.3] - 2026-04-07

### Changed

- `tsup` configuration further enhanced for improved bundling reliability

## [0.2.2] - 2026-04-07

### Fixed

- CLI bundling: switched to `noExternal` in tsup config to inline React, Ink, and related dependencies — resolves dual-React and CJS/ESM issues on install

## [0.2.1] - 2026-04-07

### Added

- GitHub Actions workflow for automated publishing to npm
- Issue templates for bug reports, feature requests, and general feedback

## [0.2.0] - 2026-04-07

### Changed

- Version bump to mark the React/Ink migration as stable

## [0.1.1] - 2026-04-07

### Added

- Full React/Ink UI rewrite — replaced imperative OpenTUI renderer with React components
- `App`, `SearchInput`, `SkillList`, `SkillCard`, `SelectionPanel`, `AgentSelector`, `InstallPanel`, `HelpText` components
- `useSkillSearch` and `useAppKeyboardNavigation` hooks
- `store.ts` — centralized reducer for app state
- `skills-lock.json` for managing installed skill dependencies

### Removed

- Legacy imperative OpenTUI components (`app.ts`, `skill-card.ts`, `selection-panel.ts`, `install-panel.ts`, `keyboard-nav-controller.ts`, `labeled-input.ts`, `skill-search-handler.ts`, `copy-to-clipboard.ts`)

## [0.1.0] - 2026-04-06

### Added

- Initial skillsTUI package — terminal UI for discovering and installing Claude Code / multi-agent skills
- `searchSkills()` API client hitting `https://skills.sh/api/search`, sorted by install count
- Imperative OpenTUI renderer with skill search, selection panel, agent selector, and install panel
- Clipboard support (`Ctrl+Y`) and install via `npx skills add` (`Ctrl+I`)
- `Ctrl+C` to exit
