import os from 'os';
import path from 'path';
import fs from 'fs/promises';

const homedir = os.homedir();

export const AGENT_PRESETS = [
  {
    id: 'antigravity',
    name: 'Google Antigravity',
    subtitle: 'DeepMind Agentic Assistant',
    color: 'emerald',
    badge: 'Official',
    icon: 'Sparkles',
    // PRIMARY: ~/.gemini/config/skills (per Antigravity CLI docs - official skill install location)
    // SECONDARY: ~/.agents/skills (canonical Agent Skills standard, also loaded)
    // LEGACY: ~/.gemini/antigravity/skills (older Antigravity IDE versions)
    primaryInstallDir: path.join(homedir, '.gemini', 'config', 'skills'),
    // All roots that Antigravity loads for the '/' slash command menu:
    globalRoots: [
      { path: path.join(homedir, '.gemini', 'config', 'skills'), label: 'User Skills (Config)', isEditable: true },
      { path: path.join(homedir, '.agents', 'skills'), label: 'Agents Skills (Global)', isEditable: true },
      { path: path.join(homedir, '.gemini', 'antigravity', 'skills'), label: 'User Skills (Legacy)', isEditable: true },
      { path: path.join(homedir, '.gemini', 'skills'), label: 'Gemini Skills', isEditable: true },
      { path: path.join(homedir, '.gemini', 'antigravity', 'builtin', 'skills'), label: 'Core Built-in', isEditable: false }
    ],
    pluginsDir: path.join(homedir, '.gemini', 'config', 'plugins'),
    workspaceSubdir: '.gemini/skills',
    docUrl: 'https://antigravity.google',
    format: 'standard'
  },
  {
    id: 'claude',
    name: 'Claude Code',
    subtitle: 'Anthropic CLI & Research Agent',
    color: 'amber',
    badge: 'Popular',
    icon: 'Terminal',
    // Claude Code loads skills from ~/.claude/skills; slash commands from ~/.claude/commands
    primaryInstallDir: path.join(homedir, '.claude', 'skills'),
    globalRoots: [
      { path: path.join(homedir, '.claude', 'skills'), label: 'Claude Global Skills', isEditable: true },
      { path: path.join(homedir, '.claude', 'commands'), label: 'Claude Slash Commands', isEditable: true }
    ],
    workspaceSubdir: '.claude/skills',
    docUrl: 'https://docs.anthropic.com/en/docs/agents-and-tools/claude-code',
    format: 'standard'
  },
  {
    id: 'cursor',
    name: 'Cursor AI',
    subtitle: 'Cursor Rules & Custom Skills',
    color: 'sky',
    badge: 'IDE',
    icon: 'Code2',
    // Cursor loads global rules from ~/.cursor/rules (as .mdc files)
    primaryInstallDir: path.join(homedir, '.cursor', 'rules'),
    globalRoots: [
      { path: path.join(homedir, '.cursor', 'rules'), label: 'Cursor Global Rules', isEditable: true },
      { path: path.join(homedir, '.cursor', 'skills'), label: 'Cursor Global Skills', isEditable: true }
    ],
    workspaceSubdir: '.cursor/rules',
    docUrl: 'https://docs.cursor.com/context/rules-for-ai',
    format: 'cursor'
  },
  {
    id: 'windsurf',
    name: 'Windsurf / Cascade',
    subtitle: 'Codeium Agentic IDE & Rules',
    color: 'teal',
    badge: 'IDE',
    icon: 'Wind',
    // Windsurf loads global rules from ~/.codeium/windsurf/memories and global_rules.md
    primaryInstallDir: path.join(homedir, '.codeium', 'windsurf', 'skills'),
    globalRoots: [
      { path: path.join(homedir, '.codeium', 'windsurf', 'skills'), label: 'Windsurf Global Skills', isEditable: true },
      { path: path.join(homedir, '.windsurf', 'skills'), label: 'Windsurf Skills', isEditable: true }
    ],
    workspaceSubdir: '.windsurf/skills',
    docUrl: 'https://codeium.com/windsurf',
    format: 'standard'
  },
  {
    id: 'cline',
    name: 'Cline / Roo Code',
    subtitle: 'Autonomous Coding Agent',
    color: 'purple',
    badge: 'Agent',
    icon: 'Bot',
    primaryInstallDir: path.join(homedir, '.cline', 'skills'),
    globalRoots: [
      { path: path.join(homedir, '.cline', 'skills'), label: 'Cline Global Skills', isEditable: true },
      { path: path.join(homedir, '.roomodes'), label: 'Roo Code Custom Modes', isEditable: true }
    ],
    workspaceSubdir: '.clinerules',
    docUrl: 'https://github.com/cline/cline',
    format: 'standard'
  },
  {
    id: 'codex',
    name: 'OpenAI Codex',
    subtitle: 'Codex CLI & Automation Skills',
    color: 'rose',
    badge: 'OpenAI',
    icon: 'Cpu',
    // Codex loads skills from ~/.codex/skills (confirmed on this system)
    primaryInstallDir: path.join(homedir, '.codex', 'skills'),
    globalRoots: [
      { path: path.join(homedir, '.codex', 'skills'), label: 'Codex Skills', isEditable: true }
    ],
    workspaceSubdir: '.codex/skills',
    docUrl: 'https://platform.openai.com',
    format: 'standard'
  },
  {
    id: 'copilot',
    name: 'GitHub Copilot',
    subtitle: 'VS Code & GitHub Agent Mode',
    color: 'indigo',
    badge: 'GitHub',
    icon: 'GitMerge',
    // Copilot custom instructions live in ~/.github/copilot-instructions.md or workspace .github/copilot-instructions.md
    primaryInstallDir: path.join(homedir, '.github', 'copilot', 'skills'),
    globalRoots: [
      { path: path.join(homedir, '.github', 'copilot', 'skills'), label: 'Copilot Global Skills', isEditable: true },
      { path: path.join(homedir, '.github'), label: 'GitHub Config', isEditable: true }
    ],
    workspaceSubdir: '.github/copilot/skills',
    docUrl: 'https://docs.github.com/en/copilot',
    format: 'standard'
  },
  {
    id: 'custom',
    name: 'Custom Agent / Folder',
    subtitle: 'Install into any directory on disk',
    color: 'gray',
    badge: 'Custom',
    icon: 'FolderCog',
    primaryInstallDir: '',
    globalRoots: [],
    workspaceSubdir: '',
    format: 'standard'
  }
];

export function resolveAgentPath(agentId, scope = 'global', customPath = '', workspaceDir = '') {
  const agent = AGENT_PRESETS.find(a => a.id === agentId);

  if (agentId === 'custom') {
    return customPath ? path.resolve(customPath) : '';
  }

  if (!agent) {
    throw new Error(`Unknown agent: ${agentId}`);
  }

  if (scope === 'workspace') {
    const wsRoot = workspaceDir ? path.resolve(workspaceDir) : process.cwd();
    return path.join(wsRoot, agent.workspaceSubdir);
  }

  return agent.primaryInstallDir;
}

export async function getAgentsList(workspaceDir = '', customPath = '') {
  const agents = [];

  for (const preset of AGENT_PRESETS) {
    if (preset.id === 'custom') {
      const resolvedCustom = customPath ? path.resolve(customPath) : '';
      let customExists = false;
      let customCount = 0;
      if (resolvedCustom) {
        try {
          const stat = await fs.stat(resolvedCustom);
          if (stat.isDirectory()) {
            customExists = true;
            const items = await fs.readdir(resolvedCustom);
            customCount = items.length;
          }
        } catch {}
      }

      agents.push({
        ...preset,
        customPath: resolvedCustom,
        isDetected: customExists,
        resolvedPath: resolvedCustom,
        globalCount: customCount,
        workspaceCount: 0,
        slashSkillsCount: customCount
      });
      continue;
    }

    let totalSkillsOnSlash = 0;
    const seenSkills = new Set();
    let primaryExists = false;

    try {
      const stat = await fs.stat(preset.primaryInstallDir);
      if (stat.isDirectory()) primaryExists = true;
    } catch {}

    for (const root of preset.globalRoots) {
      try {
        const stat = await fs.stat(root.path);
        if (stat.isDirectory()) {
          const items = await fs.readdir(root.path);
          items.forEach(i => seenSkills.add(i.toLowerCase()));
        }
      } catch {}
    }

    if (preset.pluginsDir) {
      try {
        const plugins = await fs.readdir(preset.pluginsDir, { withFileTypes: true });
        for (const p of plugins) {
          if (p.isDirectory()) {
            const pSkillsDir = path.join(preset.pluginsDir, p.name, 'skills');
            try {
              const pSkills = await fs.readdir(pSkillsDir);
              pSkills.forEach(s => seenSkills.add(s.toLowerCase()));
            } catch {}
          }
        }
      } catch {}
    }

    totalSkillsOnSlash = seenSkills.size;

    let wsPath = '';
    let wsExists = false;
    let wsCount = 0;

    if (preset.workspaceSubdir) {
      const wsRoot = workspaceDir ? path.resolve(workspaceDir) : process.cwd();
      wsPath = path.join(wsRoot, preset.workspaceSubdir);
      try {
        const stat = await fs.stat(wsPath);
        if (stat.isDirectory()) {
          wsExists = true;
          const items = await fs.readdir(wsPath);
          wsCount = items.length;
        }
      } catch {}
    }

    agents.push({
      ...preset,
      globalPath: preset.primaryInstallDir,
      globalExists: primaryExists,
      globalCount: totalSkillsOnSlash,
      slashSkillsCount: totalSkillsOnSlash,
      workspacePath: wsPath,
      workspaceExists: wsExists,
      workspaceCount: wsCount,
      isDetected: primaryExists || totalSkillsOnSlash > 0
    });
  }

  return agents;
}

export async function ensureTargetDirectory(targetPath) {
  if (!targetPath) {
    throw new Error('Target path cannot be empty');
  }
  await fs.mkdir(targetPath, { recursive: true });
  return targetPath;
}
