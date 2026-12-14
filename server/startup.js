/**
 * startup.js
 *
 * Runs once when the server boots.
 * For every known agent:
 *   1. Detect whether the agent appears to be installed on this machine
 *      (by checking any of its known config dirs / binaries).
 *   2. For each writable skills root that doesn't yet exist → create it.
 *   3. Return a structured report consumed by /api/startup.
 */

import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { execSync } from 'child_process';
import { AGENT_PRESETS } from './agents.js';

const homedir = os.homedir();

// ─── Detection heuristics ─────────────────────────────────────────────────────
// Paths / executables that indicate the agent is actually installed.
// We check these BEFORE creating directories, so we don't litter the user's
// home with empty folders for agents they don't have.

const AGENT_DETECTION_HINTS = {
  antigravity: {
    // The ~/.gemini dir itself signals the Gemini / Antigravity toolchain
    checkPaths: [
      path.join(homedir, '.gemini'),
      path.join(homedir, '.gemini', 'antigravity'),
      path.join(homedir, '.gemini', 'antigravity-cli'),
    ],
    // Always create the skills dir for Antigravity (it's the host app)
    alwaysCreate: true,
  },
  claude: {
    checkPaths: [
      path.join(homedir, '.claude'),
    ],
    checkBinaries: ['claude'],
  },
  cursor: {
    checkPaths: [
      path.join(homedir, '.cursor'),
      path.join(homedir, 'AppData', 'Local', 'Programs', 'cursor'),
      path.join(homedir, 'AppData', 'Roaming', 'Cursor'),
    ],
  },
  windsurf: {
    checkPaths: [
      path.join(homedir, '.codeium'),
      path.join(homedir, '.codeium', 'windsurf'),
      path.join(homedir, 'AppData', 'Local', 'Programs', 'windsurf'),
    ],
    checkBinaries: ['windsurf'],
  },
  cline: {
    checkPaths: [
      path.join(homedir, '.cline'),
      path.join(homedir, '.roomodes'),
    ],
    checkBinaries: ['cline'],
  },
  codex: {
    checkPaths: [
      path.join(homedir, '.codex'),
    ],
    checkBinaries: ['codex'],
  },
  copilot: {
    checkPaths: [
      path.join(homedir, '.github'),
      path.join(homedir, 'AppData', 'Local', 'Programs', 'Microsoft VS Code'),
      path.join(homedir, 'AppData', 'Roaming', 'Code', 'User', 'extensions'),
    ],
  },
  custom: {
    // Never auto-create for custom; user picks the path manually
    skip: true,
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function pathExists(p) {
  try { await fs.access(p); return true; } catch { return false; }
}

async function isDirectory(p) {
  try { return (await fs.stat(p)).isDirectory(); } catch { return false; }
}

function binaryExists(bin) {
  try {
    const cmd = process.platform === 'win32'
      ? `where ${bin} 2>nul`
      : `which ${bin} 2>/dev/null`;
    execSync(cmd, { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

async function agentIsInstalled(agentId) {
  const hints = AGENT_DETECTION_HINTS[agentId];
  if (!hints) return false;
  if (hints.skip) return false;
  if (hints.alwaysCreate) return true;

  // Check config paths
  for (const p of (hints.checkPaths || [])) {
    if (await pathExists(p)) return true;
  }

  // Check binaries on PATH
  for (const bin of (hints.checkBinaries || [])) {
    if (binaryExists(bin)) return true;
  }

  return false;
}

// ─── Main initializer ─────────────────────────────────────────────────────────

/**
 * @returns {Promise<StartupReport>}
 *
 * StartupReport = {
 *   ranAt: string (ISO date),
 *   agents: AgentInitResult[]
 * }
 *
 * AgentInitResult = {
 *   agentId, agentName,
 *   detected: boolean,
 *   foldersChecked: { path, existed, created, error? }[]
 * }
 */
export async function initializeAgentDirectories() {
  const ranAt = new Date().toISOString();
  const agents = [];

  for (const preset of AGENT_PRESETS) {
    if (preset.id === 'custom') continue;

    const hints = AGENT_DETECTION_HINTS[preset.id] || {};
    if (hints.skip) continue;

    const detected = await agentIsInstalled(preset.id);

    const result = {
      agentId: preset.id,
      agentName: preset.name,
      detected,
      foldersChecked: [],
    };

    if (!detected) {
      // Don't create any dirs for agents that aren't installed
      agents.push(result);
      continue;
    }

    // Collect all writable paths we should ensure exist
    const pathsToEnsure = new Set();

    // Primary install dir
    if (preset.primaryInstallDir) {
      pathsToEnsure.add(preset.primaryInstallDir);
    }

    // All editable global roots
    for (const root of (preset.globalRoots || [])) {
      if (root.isEditable) {
        pathsToEnsure.add(root.path);
      }
    }

    for (const dirPath of pathsToEnsure) {
      const entry = { path: dirPath, existed: false, created: false };

      try {
        const exists = await pathExists(dirPath);
        entry.existed = exists;

        if (!exists) {
          await fs.mkdir(dirPath, { recursive: true });
          entry.created = true;
          console.log(`[Startup] Created skills dir for ${preset.name}: ${dirPath}`);
        } else {
          // Confirm it's actually a directory (not a stray file)
          const isDir = await isDirectory(dirPath);
          if (!isDir) {
            entry.error = `Path exists but is not a directory`;
          }
        }
      } catch (err) {
        entry.error = err.message;
        console.error(`[Startup] Failed to ensure dir for ${preset.name} at ${dirPath}: ${err.message}`);
      }

      result.foldersChecked.push(entry);
    }

    agents.push(result);
  }

  const totalCreated = agents.reduce(
    (sum, a) => sum + a.foldersChecked.filter(f => f.created).length,
    0
  );

  console.log(
    `[Startup] Initialization complete. ${totalCreated} new folder(s) created across ` +
    `${agents.filter(a => a.detected).length} detected agent(s).`
  );

  return { ranAt, agents, totalCreated };
}
