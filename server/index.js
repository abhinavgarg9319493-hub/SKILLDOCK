import express from 'express';
import cors from 'cors';
import path from 'path';
import os from 'os';
import fs from 'fs/promises';
import { fileURLToPath } from 'url';
import multer from 'multer';

import { getAgentsList, resolveAgentPath, ensureTargetDirectory } from './agents.js';
import { scanSourceDirectory } from './scanner.js';
import { installSkill } from './installer.js';
import { listInstalledSkills, uninstallSkill, exportSkillZip, getAllAgentSkills } from './installed.js';
import { inspectSkillSource } from './parser.js';
import { scanGitRepository, inspectMultiSkillZip, installZipSubSkill } from './git-scanner.js';
import { openInExplorer } from './explorer.js';
import { initializeAgentDirectories } from './startup.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3456;

// Configure Multer for file/zip uploads
const uploadDir = path.join(os.tmpdir(), 'ai-skill-installer-uploads');
await fs.mkdir(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});
const upload = multer({ storage });

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Helper to determine parent folder as default skills library
const defaultParentSkillsDir = path.resolve(__dirname, '..', '..');

// ─── Run startup initialization ───────────────────────────────────────────────
// Scan every known agent, detect if installed, create missing skills folders.
let startupReport = null;
const activityLog = [
  {
    id: `act-boot-${Date.now()}`,
    timestamp: new Date().toISOString(),
    action: 'BOOT',
    message: 'SkillDock server initialized and scanned agent environments',
  },
];

function recordActivity(action, message) {
  activityLog.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    action,
    message,
  });
  if (activityLog.length > 100) activityLog.length = 100;
}

(async () => {
  try {
    startupReport = await initializeAgentDirectories();
  } catch (err) {
    console.error('[Startup] Initialization error:', err.message);
    startupReport = { ranAt: new Date().toISOString(), agents: [], totalCreated: 0, error: err.message };
  }
})();

// --- API ROUTES ---

/**
 * System paths and suggestions
 */
app.get('/api/system/paths', (req, res) => {
  res.json({
    homedir: os.homedir(),
    defaultSourceDir: defaultParentSkillsDir,
    cwd: process.cwd(),
    platform: process.platform
  });
});

/**
 * Startup initialization report
 * Returns what skill directories were found / created on boot.
 */
app.get('/api/startup', (req, res) => {
  if (!startupReport) {
    // Still initializing; return a pending state
    return res.json({ ready: false, ranAt: null, agents: [], totalCreated: 0 });
  }
  res.json({ ready: true, ...startupReport });
});

/**
 * List all agents and their detection status
 */
app.get('/api/agents', async (req, res) => {
  try {
    const { workspaceDir, customPath } = req.query;
    const agents = await getAgentsList(workspaceDir, customPath);
    res.json({ success: true, agents });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Discover/scan skills from a source directory (folders, zips, files)
 */
app.get('/api/skills/discovered', async (req, res) => {
  try {
    const sourceDir = req.query.dir ? path.resolve(req.query.dir) : defaultParentSkillsDir;
    const targetDir = req.query.targetDir ? path.resolve(req.query.targetDir) : '';

    const scanResult = await scanSourceDirectory(sourceDir, targetDir);
    res.json({ success: true, ...scanResult });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * List all active skills visible on '/' slash command for the given agent
 */
app.get('/api/skills/installed', async (req, res) => {
  try {
    const { agentId, scope, customPath, workspaceDir } = req.query;
    const result = await getAllAgentSkills(
      agentId || 'antigravity',
      scope || 'global',
      customPath || '',
      workspaceDir || ''
    );
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Preview a skill's content and metadata
 */
app.get('/api/skills/preview', async (req, res) => {
  try {
    const { sourcePath } = req.query;
    if (!sourcePath) {
      return res.status(400).json({ success: false, error: 'sourcePath is required' });
    }

    const inspected = await inspectSkillSource(sourcePath);
    res.json({ success: true, skill: inspected });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Install one or multiple skills from disk paths
 */
app.post('/api/skills/install', async (req, res) => {
  try {
    const {
      skills,           // Array of { sourcePath, sourceType, skillName } OR multi-skill result
      targetAgents,     // Array of { agentId, scope, customPath, workspaceDir } OR single targetDirectory
      targetDirectory,  // Explicit direct target directory
      overwrite = true
    } = req.body;

    if (!skills || !Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({ success: false, error: 'No skills provided to install' });
    }

    // Handle multi-skill ZIP result (when ZIP contains multiple skills)
    if (skills.length > 0 && skills[0].type === 'multi-skill') {
      // Return selection UI data - show available skills from ZIP
      return res.json({
        type: 'multi-skill-selection',
        skills: skills,
        message: 'ZIP contains multiple skills. Please select which to install:',
        skillsList: skills.map((s, i) => `${i + 1}. ${s.name}: ${s.description || ''}`).join('\n')
      });
    }

    // Handle single-skill result from ZIP (when ZIP contains one skill)
    if (skills.length > 0 && skills[0].type === 'single-skill-result') {
      const item = skills[0];
      const targetDirs = [];
      if (targetDirectory) {
        targetDirs.push(path.resolve(targetDirectory));
      } else if (targetAgents && Array.isArray(targetAgents)) {
        for (const agent of targetAgents) {
          const resolved = resolveAgentPath(
            agent.agentId,
            agent.scope || 'global',
            agent.customPath || '',
            agent.workspaceDir || ''
          );
          if (resolved && !targetDirs.includes(resolved)) {
            targetDirs.push(resolved);
          }
        }
      }

      if (targetDirs.length === 0) {
        return res.status(400).json({ success: false, error: 'No valid target directory or agents selected' });
      }

      const results = [];
      const errors = [];

      for (const targetDir of targetDirs) {
        try {
          const installed = await installSkill({
            sourceType: 'zip',
            sourcePath: item.zipPath,
            skillName: item.name,
            targetDirectory: targetDir,
            overwrite: Boolean(overwrite)
          });
          results.push(installed);
        } catch (err) {
          errors.push({
            skill: item.name,
            targetDir,
            error: err.message
          });
        }
      }

      res.json({
        success: errors.length === 0,
        installedCount: results.length,
        errorsCount: errors.length,
        results,
        errors
      });
      return;
    }

    // Resolve all target directories (normal path)
    const targetDirs = [];
    if (targetDirectory) {
      targetDirs.push(path.resolve(targetDirectory));
    } else if (targetAgents && Array.isArray(targetAgents)) {
      for (const agent of targetAgents) {
        const resolved = resolveAgentPath(
          agent.agentId,
          agent.scope || 'global',
          agent.customPath || '',
          agent.workspaceDir || ''
        );
        if (resolved && !targetDirs.includes(resolved)) {
          targetDirs.push(resolved);
        }
      }
    }

    if (targetDirs.length === 0) {
      return res.status(400).json({ success: false, error: 'No valid target directory or agents selected' });
    }

    const results = [];
    const errors = [];

    for (const targetDir of targetDirs) {
      for (const item of skills) {
        try {
          const installed = await installSkill({
            sourceType: item.sourceType || 'directory',
            sourcePath: item.sourcePath,
            skillName: item.skillName,
            targetDirectory: targetDir,
            overwrite: Boolean(overwrite)
          });
          results.push(installed);
        } catch (err) {
          errors.push({
            skill: item.skillName || item.sourcePath,
            targetDir,
            error: err.message
          });
        }
      }
    }

    res.json({
      success: errors.length === 0,
      installedCount: results.length,
      errorsCount: errors.length,
      results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Clone a Git repository and scan all SKILL.md packages for user approval
 */
app.post('/api/skills/git/scan', async (req, res) => {
  try {
    const { repoUrl } = req.body || {};
    const scanResult = await scanGitRepository(repoUrl);
    res.json({
      success: true,
      requiresApproval: true,
      sourceKind: 'git',
      ...scanResult
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * Install user-approved skills from a scanned Git repository
 */
app.post('/api/skills/git/install', async (req, res) => {
  const { skills = [], targetAgents, targetDirectory, overwrite = true, tempDir, cleanupTempDir = true } = req.body || {};
  try {
    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({ success: false, error: 'No skills approved for installation.' });
    }

    const targetDirs = [];
    if (targetDirectory) {
      targetDirs.push(path.resolve(targetDirectory));
    } else if (Array.isArray(targetAgents)) {
      for (const agent of targetAgents) {
        const resolved = resolveAgentPath(agent.agentId, agent.scope || 'global', agent.customPath || '', agent.workspaceDir || '');
        if (resolved && !targetDirs.includes(resolved)) targetDirs.push(resolved);
      }
    }
    if (targetDirs.length === 0) {
      return res.status(400).json({ success: false, error: 'No target agents selected.' });
    }

    const results = [];
    const errors = [];
    for (const targetDir of targetDirs) {
      for (const item of skills) {
        try {
          const installed = await installSkill({
            sourceType: 'directory',
            sourcePath: item.sourcePath,
            skillName: item.name || item.skillName,
            targetDirectory: targetDir,
            overwrite: Boolean(overwrite)
          });
          results.push(installed);
        } catch (err) {
          errors.push({ skill: item.name || item.sourcePath, targetDir, error: err.message });
        }
      }
    }

    res.json({
      success: errors.length === 0,
      installedCount: results.length,
      errorsCount: errors.length,
      results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (cleanupTempDir && tempDir && tempDir.includes('skilldock-git-')) {
      fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

/**
 * Install user-approved skills from an uploaded multi-skill ZIP archive
 */
app.post('/api/skills/zip/install', async (req, res) => {
  const { zipPath, selectedSkills = [], targetAgents, targetDirectory, overwrite = true } = req.body || {};
  try {
    if (!zipPath || !Array.isArray(selectedSkills) || selectedSkills.length === 0) {
      return res.status(400).json({ success: false, error: 'zipPath and selectedSkills are required.' });
    }

    const targetDirs = [];
    if (targetDirectory) {
      targetDirs.push(path.resolve(targetDirectory));
    } else if (Array.isArray(targetAgents)) {
      for (const agent of targetAgents) {
        const resolved = resolveAgentPath(agent.agentId, agent.scope || 'global', agent.customPath || '', agent.workspaceDir || '');
        if (resolved && !targetDirs.includes(resolved)) targetDirs.push(resolved);
      }
    }
    if (targetDirs.length === 0) {
      return res.status(400).json({ success: false, error: 'No target agents selected.' });
    }

    const results = [];
    const errors = [];
    for (const targetDir of targetDirs) {
      for (const item of selectedSkills) {
        try {
          const installed = await installZipSubSkill({
            zipPath,
            skillDirInZip: item.skillDirInZip,
            skillName: item.name,
            targetDirectory: targetDir,
            overwrite: Boolean(overwrite)
          });
          results.push(installed);
        } catch (err) {
          errors.push({ skill: item.name, targetDir, error: err.message });
        }
      }
    }

    res.json({
      success: errors.length === 0,
      installedCount: results.length,
      errorsCount: errors.length,
      results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (zipPath && zipPath.includes('ai-skill-installer-uploads')) {
      fs.unlink(zipPath).catch(() => {});
    }
  }
});

/**
 * Upload a file or zip and install directly to selected agent(s)
 */
app.post('/api/skills/upload', upload.array('files'), async (req, res) => {
  try {
    const files = req.files;
    const { agentId, scope, customPath, workspaceDir, targetDirectory, overwrite = 'true' } = req.body;

    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, error: 'No files uploaded' });
    }

    let targetDir = targetDirectory ? path.resolve(targetDirectory) : '';
    if (!targetDir && agentId) {
      targetDir = resolveAgentPath(agentId, scope || 'global', customPath || '', workspaceDir || '');
    }

    if (!targetDir) {
      return res.status(400).json({ success: false, error: 'Target directory could not be resolved' });
    }

    const results = [];
    const errors = [];

    for (const file of files) {
      let keepTempForApproval = false;
      try {
        const ext = path.extname(file.originalname).toLowerCase();
        if (ext === '.zip') {
          const multi = inspectMultiSkillZip(file.path);
          if (multi.totalCount > 1 && files.length === 1) {
            keepTempForApproval = true;
            return res.json({
              success: true,
              requiresApproval: true,
              sourceKind: 'zip',
              fileName: file.originalname,
              zipPath: file.path,
              totalCount: multi.totalCount,
              skills: multi.skills
            });
          }
        }
        const sourceType = ext === '.zip' ? 'zip' : 'file';

        const installed = await installSkill({
          sourceType,
          sourcePath: file.path,
          skillName: path.basename(file.originalname, ext),
          targetDirectory: targetDir,
          overwrite: overwrite === 'true'
        });
        results.push(installed);
      } catch (err) {
        errors.push({
          file: file.originalname,
          error: err.message
        });
      } finally {
        if (!keepTempForApproval) {
          try {
            await fs.unlink(file.path);
          } catch {}
        }
      }
    }

    res.json({
      success: errors.length === 0,
      installedCount: results.length,
      errorsCount: errors.length,
      results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Clone a Git repository and scan all SKILL.md packages for user approval
 */
app.post('/api/skills/git/scan', async (req, res) => {
  try {
    const { repoUrl } = req.body || {};
    const scanResult = await scanGitRepository(repoUrl);
    res.json({
      success: true,
      requiresApproval: true,
      sourceKind: 'git',
      ...scanResult
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/**
 * Install user-approved skills from a scanned Git repository
 */
app.post('/api/skills/git/install', async (req, res) => {
  const { skills = [], targetAgents, targetDirectory, overwrite = true, tempDir, cleanupTempDir = true } = req.body || {};
  try {
    if (!Array.isArray(skills) || skills.length === 0) {
      return res.status(400).json({ success: false, error: 'No skills approved for installation.' });
    }

    const targetDirs = [];
    if (targetDirectory) {
      targetDirs.push(path.resolve(targetDirectory));
    } else if (Array.isArray(targetAgents)) {
      for (const agent of targetAgents) {
        const resolved = resolveAgentPath(agent.agentId, agent.scope || 'global', agent.customPath || '', agent.workspaceDir || '');
        if (resolved && !targetDirs.includes(resolved)) targetDirs.push(resolved);
      }
    }
    if (targetDirs.length === 0) {
      return res.status(400).json({ success: false, error: 'No target agents selected.' });
    }

    const results = [];
    const errors = [];
    for (const targetDir of targetDirs) {
      for (const item of skills) {
        try {
          const installed = await installSkill({
            sourceType: 'directory',
            sourcePath: item.sourcePath,
            skillName: item.name || item.skillName,
            targetDirectory: targetDir,
            overwrite: Boolean(overwrite)
          });
          results.push(installed);
        } catch (err) {
          errors.push({ skill: item.name || item.sourcePath, targetDir, error: err.message });
        }
      }
    }

    res.json({
      success: errors.length === 0,
      installedCount: results.length,
      errorsCount: errors.length,
      results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (cleanupTempDir && tempDir && tempDir.includes('skilldock-git-')) {
      fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    }
  }
});

/**
 * Install user-approved skills from an uploaded multi-skill ZIP archive
 */
app.post('/api/skills/zip/install', async (req, res) => {
  const { zipPath, selectedSkills = [], targetAgents, targetDirectory, overwrite = true } = req.body || {};
  try {
    if (!zipPath || !Array.isArray(selectedSkills) || selectedSkills.length === 0) {
      return res.status(400).json({ success: false, error: 'zipPath and selectedSkills are required.' });
    }

    const targetDirs = [];
    if (targetDirectory) {
      targetDirs.push(path.resolve(targetDirectory));
    } else if (Array.isArray(targetAgents)) {
      for (const agent of targetAgents) {
        const resolved = resolveAgentPath(agent.agentId, agent.scope || 'global', agent.customPath || '', agent.workspaceDir || '');
        if (resolved && !targetDirs.includes(resolved)) targetDirs.push(resolved);
      }
    }
    if (targetDirs.length === 0) {
      return res.status(400).json({ success: false, error: 'No target agents selected.' });
    }

    const results = [];
    const errors = [];
    for (const targetDir of targetDirs) {
      for (const item of selectedSkills) {
        try {
          const installed = await installZipSubSkill({
            zipPath,
            skillDirInZip: item.skillDirInZip,
            skillName: item.name,
            targetDirectory: targetDir,
            overwrite: Boolean(overwrite)
          });
          results.push(installed);
        } catch (err) {
          errors.push({ skill: item.name, targetDir, error: err.message });
        }
      }
    }

    res.json({
      success: errors.length === 0,
      installedCount: results.length,
      errorsCount: errors.length,
      results,
      errors
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  } finally {
    if (zipPath && zipPath.includes('ai-skill-installer-uploads')) {
      fs.unlink(zipPath).catch(() => {});
    }
  }
});

/**
 * Create a new skill from markdown text / prompt and install
 */
app.post('/api/skills/create', async (req, res) => {
  try {
    const { name, description, content, targetDirectory, agentId, scope, customPath, workspaceDir, overwrite = true } = req.body;

    if (!name || !content) {
      return res.status(400).json({ success: false, error: 'Name and content are required' });
    }

    let targetDir = targetDirectory ? path.resolve(targetDirectory) : '';
    if (!targetDir && agentId) {
      targetDir = resolveAgentPath(agentId, scope || 'global', customPath || '', workspaceDir || '');
    }

    if (!targetDir) {
      return res.status(400).json({ success: false, error: 'Target directory is required' });
    }

    const installed = await installSkill({
      sourceType: 'raw',
      rawContent: content,
      skillName: name,
      targetDirectory: targetDir,
      overwrite: Boolean(overwrite)
    });

    res.json({ success: true, skill: installed });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Uninstall / delete a skill
 */
app.delete('/api/skills/uninstall', async (req, res) => {
  try {
    const { skillName, targetDirectory, agentId, scope, customPath, workspaceDir } = req.body;

    if (!skillName) {
      return res.status(400).json({ success: false, error: 'skillName is required' });
    }

    let targetDir = targetDirectory ? path.resolve(targetDirectory) : '';
    if (!targetDir && agentId) {
      targetDir = resolveAgentPath(agentId, scope || 'global', customPath || '', workspaceDir || '');
    }

    if (!targetDir) {
      return res.status(400).json({ success: false, error: 'Target directory is required' });
    }

    const result = await uninstallSkill(targetDir, skillName);
    recordActivity('UNINSTALL', `Uninstalled "${skillName}" from ${agentId || targetDir}`);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Export a skill as a zip download
 */
app.get('/api/skills/export', async (req, res) => {
  try {
    const { skillPath } = req.query;
    if (!skillPath) {
      return res.status(400).json({ success: false, error: 'skillPath is required' });
    }

    const zipBuffer = await exportSkillZip(skillPath);
    const fileName = `${path.basename(skillPath)}.zip`;

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(zipBuffer);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Check which agents currently have a given skill docked
 */
app.get('/api/skills/targets', async (req, res) => {
  try {
    const { skillName, scope = 'global', customPath = '', workspaceDir = '' } = req.query;
    if (!skillName) {
      return res.status(400).json({ success: false, error: 'skillName is required' });
    }

    const agents = await getAgentsList(workspaceDir, customPath);
    const targets = {};

    await Promise.all(
      agents.map(async (agent) => {
        const dir =
          agent.id === 'custom'
            ? customPath
            : scope === 'workspace'
            ? agent.workspacePath
            : agent.globalPath;
        if (!dir) {
          targets[agent.id] = false;
          return;
        }
        const folderCandidate = path.join(dir, skillName);
        const fileCandidate = path.join(dir, `${skillName}.md`);
        try {
          await fs.access(folderCandidate);
          targets[agent.id] = true;
        } catch {
          try {
            await fs.access(fileCandidate);
            targets[agent.id] = true;
          } catch {
            targets[agent.id] = false;
          }
        }
      })
    );

    res.json({ success: true, targets });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Toggle a skill's docked state for a specific agent from the Live Inspector
 */
app.post('/api/skills/toggle-target', async (req, res) => {
  try {
    const { skillName, sourcePath, agentId, scope = 'global', customPath = '', workspaceDir = '', docked } = req.body;
    if (!skillName || !agentId) {
      return res.status(400).json({ success: false, error: 'skillName and agentId are required' });
    }

    const targetDir = resolveAgentPath(agentId, scope, customPath, workspaceDir);
    if (!targetDir) {
      return res.status(400).json({ success: false, error: 'Could not resolve target directory for agent' });
    }

    if (docked) {
      if (!sourcePath) {
        return res.status(400).json({ success: false, error: 'sourcePath is required to dock skill' });
      }
      const stat = await fs.stat(sourcePath);
      const sourceType = stat.isDirectory() ? 'directory' : 'file';
      await installSkill({
        sourceType,
        sourcePath,
        skillName,
        targetDirectory: targetDir,
        overwrite: true,
      });
    } else {
      await uninstallSkill(targetDir, skillName);
    }

    res.json({ success: true, agentId, docked: Boolean(docked) });
    recordActivity(docked ? 'DOCK' : 'UNDOCK', `${docked ? 'Docked' : 'Removed'} "${skillName}" (${agentId})`);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Recent session activity log
 */
app.get('/api/activity', (req, res) => {
  res.json({ success: true, items: activityLog });
});

/**
 * Security audit of installed skills for the active agent
 */
app.get('/api/security/audit', async (req, res) => {
  try {
    const { agentId = 'antigravity', scope = 'global', customPath = '', workspaceDir = '' } = req.query;
    const result = await getAllAgentSkills(agentId, scope, customPath, workspaceDir);
    const items = (result.skills || []).slice(0, 60).map((skill) => {
      const text = `${skill.description || ''} ${skill.name || ''}`.toLowerCase();
      const requiresShell = /\b(shell|bash|powershell|exec|command|terminal|sql|rm|sudo)\b/.test(text);
      const requiresNet = /\b(http|fetch|curl|api|network|webhook|git|scrape)\b/.test(text);
      const risk = requiresShell ? 'Review Shell' : requiresNet ? 'Network Access' : 'Low Risk';
      return {
        name: skill.name,
        slashCommand: skill.slashCommand || `/${skill.name}`,
        risk,
        scope: skill.sourceLabel || agentId,
        note: requiresShell
          ? 'References shell/command execution in description'
          : requiresNet
          ? 'References external network or API calls'
          : 'Read-only / standard skill definition',
      };
    });
    res.json({ success: true, items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * Open target folder in Windows File Explorer
 */
app.post('/api/open-folder', async (req, res) => {
  try {
    const { folderPath } = req.body;
    if (!folderPath) {
      return res.status(400).json({ success: false, error: 'folderPath is required' });
    }
    await ensureTargetDirectory(folderPath);
    await openInExplorer(folderPath);
    res.json({ success: true, folderPath });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Serve frontend in production
// When running inside Electron, CLIENT_DIST_PATH is injected by the main process
const clientDistPath = process.env.CLIENT_DIST_PATH
  ? path.resolve(process.env.CLIENT_DIST_PATH)
  : path.resolve(__dirname, '..', 'client', 'dist');
app.use(express.static(clientDistPath));

app.get('*', (req, res) => {
  const indexPath = path.join(clientDistPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.send(`
        <!DOCTYPE html>
        <html>
        <head><title>AI Skill Installer</title></head>
        <body style="font-family: sans-serif; padding: 40px; text-align: center;">
          <h2>AI Skill Installer Server Running</h2>
          <p>Client build not found at ${clientDistPath}.</p>
          <p>Please run: <code>npm run build</code> or use <code>npm run dev:client</code> for frontend dev server.</p>
          <p><a href="/api/agents">View Detected Agents API</a></p>
        </body>
        </html>
      `);
    }
  });
});

app.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`  AI Skill Installer & Manager Server running!`);
  console.log(`  Local URL: http://localhost:${PORT}`);
  console.log(`  Default Skills Library: ${defaultParentSkillsDir}`);
  console.log(`======================================================\n`);
});
