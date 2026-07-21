import { spawn } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  CANONICAL_SKILLS_DIR,
  UNIVERSAL_AGENTS,
  type Agent,
} from './agents'
import type { Skill } from './types'

// An agent's `hint` is its full skills directory ('.claude/skills/'); its root
// directory is the first segment ('.claude'). OpenClaw's whole skills dir is a
// single segment ('skills'), so both collapse to the same path for it.
export function getAgentRootDirs(agents: Agent[]): string[] {
  const roots = agents
    .map((a) => a.hint.split('/').filter(Boolean)[0])
    .filter((root): root is string => Boolean(root))
  return [...new Set(roots)]
}

// The `skills` CLI skips creating an additional agent's symlink when that
// agent's root directory doesn't already exist, so installing into a fresh
// project silently leaves out '.claude/skills' and friends. Creating the roots
// up front satisfies that gate. Best-effort: a failure here must never block an
// install. See docs/effort/claude-skills-dir-not-created/adr/0001.
export function ensureAgentDirs(agents: Agent[], cwd = process.cwd()): void {
  for (const root of getAgentRootDirs(agents)) {
    try {
      mkdirSync(join(cwd, root), { recursive: true })
    } catch {
      // Ignored — the install proceeds, and verification reports what's missing.
    }
  }
}

// Mirrors the `skills` CLI's own normaliser, which decides the on-disk
// directory name for an installed skill.
function toSkillDirName(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9._]+/g, '-')
      .replace(/^[.\-]+|[.\-]+$/g, '')
      .substring(0, 255) || 'unnamed-skill'
  )
}

// Returns the agents that did not receive `skill` — empty means fully verified.
//
// The CLI names the on-disk directory after the *fetched* skill's own metadata,
// while we only hold the registry name, so a derived name can be wrong. Checking
// the canonical and agent paths under that same derived name makes a wrong guess
// harmless: if the name is wrong the canonical entry is missing too, and we stay
// silent rather than warn about an install that actually worked.
export function verifyAgentInstall(
  skill: Skill,
  agents: Agent[],
  cwd = process.cwd(),
): Agent[] {
  const dirName = toSkillDirName(skill.name)

  if (!existsSync(join(cwd, CANONICAL_SKILLS_DIR, dirName))) return []

  return agents.filter((a) => !existsSync(join(cwd, a.hint, dirName)))
}

export function generateInstallCommand(skill: Skill, agents: Agent[]): string {
  const parts = skill.command.split(' ')
  const agentArgs = agents.flatMap((a) => ['-a', a.value])
  return ['npx', '-y', ...parts.slice(1), ...agentArgs, '-y'].join(' ')
}

export function openUrl(url: string) {
  const cmd =
    process.platform === 'win32'
      ? 'cmd'
      : process.platform === 'darwin'
        ? 'open'
        : 'xdg-open'
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url]
  spawn(cmd, args, { detached: true, stdio: 'ignore' }).unref()
}

export function formatInstallCount(n: number): string {
  if (n >= 1_000_000)
    return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}k`
  return String(n)
}

export function truncateLine(text: string, maxWidth: number): string {
  if (text.length <= maxWidth) return text
  return text.slice(0, maxWidth - 1) + '…'
}

const getTextWidth = (value: string) => [...value].length

const truncateLineWithEllipsis = (line: string, maxWidth: number) => {
  if (maxWidth <= 0) {
    return ''
  }

  const ellipsis = '...'
  if (getTextWidth(line) + getTextWidth(ellipsis) <= maxWidth) {
    return `${line}${ellipsis}`
  }

  let truncatedLine = ''
  for (const char of line) {
    if (getTextWidth(truncatedLine + char + ellipsis) > maxWidth) {
      break
    }

    truncatedLine += char
  }

  if (truncatedLine.length > 0) {
    return `${truncatedLine}${ellipsis}`
  }

  return ellipsis.slice(0, maxWidth)
}

const wrapText = (text: string, maxWidth: number) => {
  if (!text || maxWidth <= 0) {
    return []
  }

  const words = text.split(' ')
  const lines: string[] = []
  let currentLine = ''

  for (const word of words) {
    const candidateLine = currentLine ? `${currentLine} ${word}` : word
    if (getTextWidth(candidateLine) <= maxWidth) {
      currentLine = candidateLine
      continue
    }

    if (currentLine) {
      lines.push(currentLine)
    }

    if (getTextWidth(word) <= maxWidth) {
      currentLine = word
      continue
    }

    let remainingWord = word
    while (getTextWidth(remainingWord) > maxWidth) {
      const slice = [...remainingWord].slice(0, maxWidth).join('')
      lines.push(slice)
      remainingWord = [...remainingWord].slice(maxWidth).join('')
    }

    currentLine = remainingWord
  }

  if (currentLine) {
    lines.push(currentLine)
  }

  return lines
}

export function clampTextToLines(
  text: string,
  maxWidth: number,
  maxLines: number,
): string {
  if (!text || maxWidth <= 0 || maxLines <= 0) {
    return ''
  }

  const wrappedLines = wrapText(text, maxWidth)

  if (wrappedLines.length <= maxLines) {
    return wrappedLines.join('\n')
  }

  const visibleLines = wrappedLines.slice(0, maxLines)
  const lastVisibleLine = visibleLines[maxLines - 1]!.trimEnd()
  visibleLines[maxLines - 1] = truncateLineWithEllipsis(
    lastVisibleLine,
    maxWidth,
  )

  return visibleLines.join('\n')
}

// Matches ANSI escape sequences (color/cursor codes) emitted by the skills CLI.
// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;?]*[A-Za-z]/g

// Pulls a human-readable reason out of a failed `skills add` output.
// The CLI marks errors with the clack '■' glyph (e.g. '■  Invalid agents: kimi-cli').
export function extractInstallError(output: string): string {
  const lines = output.replace(ANSI_REGEX, '').split('\n')

  // Prefer the clack error line ('■'); otherwise the last non-empty line.
  const errorLine = lines.find((l) => l.includes('■'))
  const clean = (l: string) => l.replace(/[│●◇◆◒◐◓◑■]/g, '').trim()

  if (errorLine) return clean(errorLine)

  const nonEmpty = lines.map(clean).filter((l) => l.length > 0)
  return nonEmpty.length > 0 ? nonEmpty[nonEmpty.length - 1]! : ''
}

export function chunkArray<T>(arr: T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < arr.length; i += size) {
    chunks.push(arr.slice(i, i + size))
  }
  return chunks
}

export function buildFullCommand(
  selectedSkills: Map<string, Skill>,
  selectedAgents: Map<string, Agent>,
): string {
  const allAgents = [...UNIVERSAL_AGENTS, ...[...selectedAgents.values()]]
  return [...selectedSkills.values()]
    .map((skill) => generateInstallCommand(skill, allAgents))
    .join(' &&\n')
}

export function buildDisplayCommand(
  selectedSkills: Map<string, Skill>,
  selectedAgents: Map<string, Agent>,
): string {
  const agents = [...selectedAgents.values()]
  return [...selectedSkills.values()]
    .map((skill) => generateInstallCommand(skill, agents))
    .join(' &&\n')
}
