import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Agent } from '../src/ui/agents'
import type { Skill } from '../src/ui/types'
import {
  clampTextToLines,
  chunkArray,
  ensureAgentDirs,
  extractInstallError,
  formatInstallCount,
  generateInstallCommand,
  getAgentRootDirs,
  truncateLine,
  verifyAgentInstall,
} from '../src/ui/utils'
import { CANONICAL_SKILLS_DIR } from '../src/ui/agents'

const agent = (value: string, hint: string): Agent => ({
  value,
  label: value,
  hint,
})

const CLAUDE_CODE = agent('claude-code', '.claude/skills/')
const WINDSURF = agent('windsurf', '.windsurf/skills/')
// OpenClaw is the only agent whose whole skills dir is a single segment.
const OPENCLAW = agent('openclaw', 'skills/')
// Not offered by skillsTUI today, but the `skills` CLI has agents nested deeper.
const TABNINE = agent('tabnine-cli', '.tabnine/agent/skills/')

const mockSkill: Skill = {
  id: 'test-skill',
  skillId: 'test-skill',
  name: 'test-skill',
  url: 'https://skills.sh/test-skill',
  command: 'npx skills add https://github.com/owner/repo --skill test-skill',
  installs: 100,
  source: 'owner/repo',
}

describe('generateInstallCommand', () => {
  test('builds correct command with agents', () => {
    const agents: Agent[] = [
      { value: 'claude-code', label: 'Claude Code', hint: '.claude/skills/' },
      { value: 'amp', label: 'Amp', hint: '.agents/skills/' },
    ]
    const result = generateInstallCommand(mockSkill, agents)
    expect(result).toBe(
      'npx -y skills add https://github.com/owner/repo --skill test-skill -a claude-code -a amp -y',
    )
  })

  test('builds correct command with no agents', () => {
    const result = generateInstallCommand(mockSkill, [])
    expect(result).toBe(
      'npx -y skills add https://github.com/owner/repo --skill test-skill -y',
    )
  })
})

describe('formatInstallCount', () => {
  test('formats thousands with k suffix', () => {
    expect(formatInstallCount(1500)).toBe('1.5k')
    expect(formatInstallCount(2000)).toBe('2k')
    expect(formatInstallCount(10000)).toBe('10k')
    expect(formatInstallCount(100000)).toBe('100k')
  })

  test('formats zero as plain number', () => {
    expect(formatInstallCount(0)).toBe('0')
  })

  test('formats millions with M suffix', () => {
    expect(formatInstallCount(2_000_000)).toBe('2M')
    expect(formatInstallCount(1_500_000)).toBe('1.5M')
    expect(formatInstallCount(2_550_000)).toBe('2.5M')
  })
})

describe('truncateLine', () => {
  test('returns text unchanged when within limit', () => {
    expect(truncateLine('hello', 10)).toBe('hello')
    expect(truncateLine('hello world', 9)).toBe('hello wo…')
  })

  test('truncates with ellipsis when over limit', () => {
    const result = truncateLine('hello world', 8)
    expect(result).toBe('hello w…')
    expect(result.length).toBe(8)
  })
})

describe('chunkArray', () => {
  test('splits array into correct chunks', () => {
    expect(chunkArray([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  })

  test('returns empty array for empty input', () => {
    expect(chunkArray([], 2)).toEqual([])
  })
})

describe('clampTextToLines', () => {
  test('returns wrapped text when it fits within the line limit', () => {
    expect(clampTextToLines('uno dos tres', 7, 2)).toBe(
      'uno dos\ntres',
    )
  })

  test('truncates the last visible line when text exceeds the line limit', () => {
    expect(clampTextToLines('uno dos tres cuatro cinco', 7, 2)).toBe(
      'uno dos\ntres...',
    )
  })

  test('splits long words before truncating', () => {
    expect(clampTextToLines('supercalifragilistico', 5, 2)).toBe(
      'super\nca...',
    )
  })
})

describe('getAgentRootDirs', () => {
  test('derives the root directory from a dotted skills dir', () => {
    expect(getAgentRootDirs([CLAUDE_CODE])).toEqual(['.claude'])
  })

  test('derives the root for an agent whose skills dir is a single segment', () => {
    expect(getAgentRootDirs([OPENCLAW])).toEqual(['skills'])
  })

  test('derives the root for a deeply nested skills dir', () => {
    expect(getAgentRootDirs([TABNINE])).toEqual(['.tabnine'])
  })

  test('deduplicates agents sharing a root directory', () => {
    const trae = agent('trae', '.trae/skills/')
    const traeCn = agent('trae-cn', '.trae/skills/')
    expect(getAgentRootDirs([trae, traeCn])).toEqual(['.trae'])
  })

  test('returns nothing for an empty agent list', () => {
    expect(getAgentRootDirs([])).toEqual([])
  })
})

describe('ensureAgentDirs', () => {
  let cwd: string

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'skillstui-ensure-'))
  })

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true })
  })

  test('creates the root directory for a selected agent', () => {
    ensureAgentDirs([CLAUDE_CODE], cwd)
    expect(existsSync(join(cwd, '.claude'))).toBe(true)
  })

  test('creates a root directory for every selected agent', () => {
    ensureAgentDirs([CLAUDE_CODE, WINDSURF, OPENCLAW], cwd)
    expect(existsSync(join(cwd, '.claude'))).toBe(true)
    expect(existsSync(join(cwd, '.windsurf'))).toBe(true)
    expect(existsSync(join(cwd, 'skills'))).toBe(true)
  })

  test('leaves an existing directory and its contents untouched', () => {
    mkdirSync(join(cwd, '.claude'), { recursive: true })
    writeFileSync(join(cwd, '.claude', 'settings.json'), '{}')

    ensureAgentDirs([CLAUDE_CODE], cwd)

    expect(existsSync(join(cwd, '.claude', 'settings.json'))).toBe(true)
  })

  test('creates nothing when no agents are selected', () => {
    ensureAgentDirs([], cwd)
    expect(existsSync(join(cwd, '.claude'))).toBe(false)
  })

  test('is idempotent across repeated calls', () => {
    ensureAgentDirs([CLAUDE_CODE], cwd)
    ensureAgentDirs([CLAUDE_CODE], cwd)
    expect(existsSync(join(cwd, '.claude'))).toBe(true)
  })

  test('does not throw when a directory cannot be created', () => {
    const notADir = join(cwd, 'file.txt')
    writeFileSync(notADir, 'not a directory')

    expect(() => ensureAgentDirs([CLAUDE_CODE], notADir)).not.toThrow()
  })
})

describe('verifyAgentInstall', () => {
  let cwd: string

  const skillNamed = (name: string): Skill => ({ ...mockSkill, name })

  /** Creates `<dir>/<name>` under the temp project, e.g. '.agents/skills'. */
  const seed = (dir: string, name: string) =>
    mkdirSync(join(cwd, dir, name), { recursive: true })

  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'skillstui-verify-'))
  })

  afterEach(() => {
    rmSync(cwd, { recursive: true, force: true })
  })

  test('reports nothing when the canonical and agent entries both exist', () => {
    seed(CANONICAL_SKILLS_DIR, 'test-skill')
    seed('.claude/skills', 'test-skill')

    expect(verifyAgentInstall(mockSkill, [CLAUDE_CODE], cwd)).toEqual([])
  })

  test('reports nothing when the agent entry is a symlink to the canonical copy', () => {
    seed(CANONICAL_SKILLS_DIR, 'test-skill')
    mkdirSync(join(cwd, '.claude/skills'), { recursive: true })
    symlinkSync(
      join(cwd, CANONICAL_SKILLS_DIR, 'test-skill'),
      join(cwd, '.claude/skills/test-skill'),
    )

    expect(verifyAgentInstall(mockSkill, [CLAUDE_CODE], cwd)).toEqual([])
  })

  test('reports the agent when the canonical entry exists but the agent entry does not', () => {
    seed(CANONICAL_SKILLS_DIR, 'test-skill')

    expect(verifyAgentInstall(mockSkill, [CLAUDE_CODE], cwd)).toEqual([
      CLAUDE_CODE,
    ])
  })

  test('reports nothing when the canonical entry is missing, whatever the agent state', () => {
    // A missing canonical entry means the derived on-disk name is wrong, not
    // that the install failed — staying silent is what prevents false warnings.
    expect(verifyAgentInstall(mockSkill, [CLAUDE_CODE], cwd)).toEqual([])

    seed('.claude/skills', 'test-skill')
    expect(verifyAgentInstall(mockSkill, [CLAUDE_CODE], cwd)).toEqual([])
  })

  test('reports exactly the agents that missed out', () => {
    seed(CANONICAL_SKILLS_DIR, 'test-skill')
    seed('.claude/skills', 'test-skill')
    seed('skills', 'test-skill')

    expect(verifyAgentInstall(mockSkill, [CLAUDE_CODE, WINDSURF, OPENCLAW], cwd))
      .toEqual([WINDSURF])
  })

  test('resolves a skill name that needs normalising to its on-disk name', () => {
    const skill = skillNamed('My Skill!')
    seed(CANONICAL_SKILLS_DIR, 'my-skill')
    seed('.claude/skills', 'my-skill')

    expect(verifyAgentInstall(skill, [CLAUDE_CODE], cwd)).toEqual([])

    rmSync(join(cwd, '.claude/skills/my-skill'), { recursive: true })
    expect(verifyAgentInstall(skill, [CLAUDE_CODE], cwd)).toEqual([CLAUDE_CODE])
  })

  test('reports nothing when no agents are given', () => {
    seed(CANONICAL_SKILLS_DIR, 'test-skill')

    expect(verifyAgentInstall(mockSkill, [], cwd)).toEqual([])
  })
})

describe('extractInstallError', () => {
  test('returns the clack error line, ANSI/glyph stripped', () => {
    const output = [
      '\x1b[?25l│',
      '\x1b[0m●  Selected 1 skill: find-skills',
      '│',
      '■  Invalid agents: kimi-cli',
      '│',
      '●  Valid agents: amp, antigravity, kimi-code-cli',
    ].join('\n')
    expect(extractInstallError(output)).toBe('Invalid agents: kimi-cli')
  })

  test('falls back to last non-empty line when no error marker', () => {
    expect(extractInstallError('first line\n\n  last line  \n')).toBe(
      'last line',
    )
  })

  test('returns empty string for empty output', () => {
    expect(extractInstallError('')).toBe('')
  })
})
