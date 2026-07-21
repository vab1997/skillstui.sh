export type Agent = {
  value: string
  label: string
  hint: string
}

// Where the `skills` CLI writes the actual skill files. Universal agents read
// from here directly; additional agents get a symlink back to it.
export const CANONICAL_SKILLS_DIR = '.agents/skills'

const CANONICAL_HINT = `${CANONICAL_SKILLS_DIR}/`

// Always included — passed as explicit -a flags to prevent CLI auto-detection
export const UNIVERSAL_AGENTS: Agent[] = [
  { value: 'amp', label: 'Amp', hint: CANONICAL_HINT },
  { value: 'antigravity', label: 'Antigravity', hint: CANONICAL_HINT },
  { value: 'cline', label: 'Cline', hint: CANONICAL_HINT },
  { value: 'codex', label: 'Codex', hint: CANONICAL_HINT },
  { value: 'cursor', label: 'Cursor', hint: CANONICAL_HINT },
  { value: 'deepagents', label: 'Deep Agents', hint: CANONICAL_HINT },
  { value: 'firebender', label: 'Firebender', hint: CANONICAL_HINT },
  { value: 'gemini-cli', label: 'Gemini CLI', hint: CANONICAL_HINT },
  { value: 'github-copilot', label: 'GitHub Copilot', hint: CANONICAL_HINT },
  { value: 'kimi-code-cli', label: 'Kimi Code CLI', hint: CANONICAL_HINT },
  { value: 'opencode', label: 'OpenCode', hint: CANONICAL_HINT },
  { value: 'replit', label: 'Replit', hint: CANONICAL_HINT },
  { value: 'warp', label: 'Warp', hint: CANONICAL_HINT },
]

// Require explicit -a flag when selected
export const ADDITIONAL_AGENTS: Agent[] = [
  { value: 'adal', label: 'AdaL', hint: '.adal/skills/' },
  { value: 'augment', label: 'Augment', hint: '.augment/skills/' },
  { value: 'bob', label: 'IBM Bob', hint: '.bob/skills/' },
  { value: 'claude-code', label: 'Claude Code', hint: '.claude/skills/' },
  { value: 'codebuddy', label: 'CodeBuddy', hint: '.codebuddy/skills/' },
  {
    value: 'command-code',
    label: 'Command Code',
    hint: '.commandcode/skills/',
  },
  { value: 'continue', label: 'Continue', hint: '.continue/skills/' },
  { value: 'cortex', label: 'Cortex Code', hint: '.cortex/skills/' },
  { value: 'crush', label: 'Crush', hint: '.crush/skills/' },
  { value: 'droid', label: 'Droid', hint: '.factory/skills/' },
  { value: 'goose', label: 'Goose', hint: '.goose/skills/' },
  { value: 'iflow-cli', label: 'iFlow CLI', hint: '.iflow/skills/' },
  { value: 'junie', label: 'Junie', hint: '.junie/skills/' },
  { value: 'kilo', label: 'Kilo Code', hint: '.kilocode/skills/' },
  { value: 'kiro-cli', label: 'Kiro CLI', hint: '.kiro/skills/' },
  { value: 'kode', label: 'Kode', hint: '.kode/skills/' },
  { value: 'mcpjam', label: 'MCPJam', hint: '.mcpjam/skills/' },
  { value: 'mistral-vibe', label: 'Mistral Vibe', hint: '.vibe/skills/' },
  { value: 'mux', label: 'Mux', hint: '.mux/skills/' },
  { value: 'neovate', label: 'Neovate', hint: '.neovate/skills/' },
  { value: 'openclaw', label: 'OpenClaw', hint: 'skills/' },
  { value: 'openhands', label: 'OpenHands', hint: '.openhands/skills/' },
  { value: 'pi', label: 'Pi', hint: '.pi/skills/' },
  { value: 'pochi', label: 'Pochi', hint: '.pochi/skills/' },
  { value: 'qoder', label: 'Qoder', hint: '.qoder/skills/' },
  { value: 'qwen-code', label: 'Qwen Code', hint: '.qwen/skills/' },
  { value: 'roo', label: 'Roo Code', hint: '.roo/skills/' },
  { value: 'trae', label: 'Trae', hint: '.trae/skills/' },
  { value: 'trae-cn', label: 'Trae CN', hint: '.trae/skills/' },
  { value: 'windsurf', label: 'Windsurf', hint: '.windsurf/skills/' },
  { value: 'zencoder', label: 'Zencoder', hint: '.zencoder/skills/' },
]
