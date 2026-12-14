import fs from 'fs/promises';
import path from 'path';
import AdmZip from 'adm-zip';
import { inspectDirectorySkill, inspectSingleFileSkill } from './parser.js';
import { AGENT_PRESETS, resolveAgentPath } from './agents.js';

/**
 * Aggregates ALL skills that appear when typing '/' for the given agent
 */
export async function getAllAgentSkills(agentId, scope = 'global', customPath = '', workspaceDir = '') {
  const agent = AGENT_PRESETS.find(a => a.id === agentId);
  const primaryDir = resolveAgentPath(agentId, scope, customPath, workspaceDir);

  if (!agent) {
    return { targetDir: primaryDir, totalCount: 0, skills: [], categories: [] };
  }

  // If custom agent, just scan that directory
  if (agentId === 'custom') {
    const list = await scanSingleDirectory(primaryDir, 'Custom Folder', true);
    return {
      targetDir: primaryDir,
      totalCount: list.length,
      skills: list,
      categories: ['Custom / Installed']
    };
  }

  const allSkillsMap = new Map();

  // 1. Scan primary install directory first (user installed skills)
  if (primaryDir) {
    const primarySkills = await scanSingleDirectory(primaryDir, 'User Skills', true);
    for (const skill of primarySkills) {
      allSkillsMap.set(skill.name.toLowerCase(), skill);
    }
  }

  // 2. Scan all global roots for this agent
  if (scope === 'global' && agent.globalRoots) {
    for (const root of agent.globalRoots) {
      if (root.path === primaryDir) continue; // already scanned
      const rootSkills = await scanSingleDirectory(root.path, root.label, root.isEditable);
      for (const skill of rootSkills) {
        if (!allSkillsMap.has(skill.name.toLowerCase())) {
          allSkillsMap.set(skill.name.toLowerCase(), skill);
        }
      }
    }
  }

  // 3. Scan plugins if present (e.g. Antigravity plugins like science, android)
  if (scope === 'global' && agent.pluginsDir) {
    try {
      const plugins = await fs.readdir(agent.pluginsDir, { withFileTypes: true });
      for (const p of plugins) {
        if (p.isDirectory()) {
          const pSkillsDir = path.join(agent.pluginsDir, p.name, 'skills');
          const pSkills = await scanSingleDirectory(pSkillsDir, `Plugin: ${p.name}`, false);
          for (const skill of pSkills) {
            if (!allSkillsMap.has(skill.name.toLowerCase())) {
              allSkillsMap.set(skill.name.toLowerCase(), skill);
            }
          }
        }
      }
    } catch {}
  }

  // 4. Scan workspace directory if workspace scope or if workspace exists
  if (agent.workspaceSubdir) {
    const wsRoot = workspaceDir ? path.resolve(workspaceDir) : process.cwd();
    const wsSkillsDir = path.join(wsRoot, agent.workspaceSubdir);
    const wsSkills = await scanSingleDirectory(wsSkillsDir, 'Workspace Skills', true);
    for (const skill of wsSkills) {
      // Workspace overrides or supplements
      allSkillsMap.set(skill.name.toLowerCase(), skill);
    }
  }

  const skills = Array.from(allSkillsMap.values());

  // Assign categories and enrich
  skills.forEach(s => {
    s.slashCommand = `/${s.name}`;
    s.category = categorizeSkill(s);
  });

  // Sort alphabetically by name
  skills.sort((a, b) => a.name.localeCompare(b.name));

  // Extract unique categories with counts
  const catCountMap = {};
  skills.forEach(s => {
    catCountMap[s.category] = (catCountMap[s.category] || 0) + 1;
  });

  const categories = Object.keys(catCountMap).sort().map(cat => ({
    name: cat,
    count: catCountMap[cat]
  }));

  return {
    targetDir: primaryDir,
    totalCount: skills.length,
    skills,
    categories
  };
}

async function scanSingleDirectory(dirPath, sourceLabel, isEditable = true) {
  if (!dirPath) return [];
  const results = [];

  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);

      if (entry.isDirectory()) {
        try {
          const inspected = await inspectDirectorySkill(fullPath);
          results.push({
            ...inspected,
            sourceLabel,
            isEditable,
            installedPath: fullPath
          });
        } catch {}
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.md' || ext === '.mdc') {
          try {
            const inspected = await inspectSingleFileSkill(fullPath);
            results.push({
              ...inspected,
              sourceLabel,
              isEditable,
              installedPath: fullPath
            });
          } catch {}
        }
      }
    }
  } catch {}

  return results;
}

function categorizeSkill(skill) {
  const name = skill.name.toLowerCase();
  const label = (skill.sourceLabel || '').toLowerCase();
  const desc = (skill.description || '').toLowerCase();

  if (name.startsWith('gsd-') || name.startsWith('gsd_')) {
    return 'GSD Workflow';
  }
  if (label.includes('science') || name.includes('alphafold') || name.includes('protein') || name.includes('pdb') || name.includes('chembl') || name.includes('genome')) {
    return 'Life Sciences & Bio';
  }
  if (name.includes('bigquery') || name.includes('dbt') || name.includes('sql') || name.includes('dataform') || name.includes('gcp') || name.includes('spark')) {
    return 'Data & Cloud';
  }
  if (name.includes('threejs') || name.includes('animation') || name.includes('anime') || name.includes('gsap') || name.includes('aframe') || name.includes('babylon') || name.includes('scroll') || name.includes('3d')) {
    return 'Web & 3D Animation';
  }
  if (label.includes('builtin') || label.includes('built-in')) {
    return 'Core Built-in';
  }
  if (label.includes('user') || label.includes('gemini')) {
    return 'User Installed';
  }
  if (label.includes('workspace')) {
    return 'Workspace Specific';
  }
  return 'General Skills';
}

/**
 * Backward compatibility alias
 */
export async function listInstalledSkills(targetDir) {
  // Return skills in target directory
  return scanSingleDirectory(targetDir, 'Installed Skills', true);
}

export async function uninstallSkill(targetDir, skillName) {
  const resolvedDir = path.resolve(targetDir);
  const targetPath = path.join(resolvedDir, skillName);

  if (!targetPath.startsWith(resolvedDir)) {
    throw new Error('Invalid path: directory traversal detected');
  }

  let deleted = false;
  try {
    await fs.rm(targetPath, { recursive: true, force: true });
    deleted = true;
  } catch {
    try {
      await fs.unlink(`${targetPath}.mdc`);
      deleted = true;
    } catch {}
  }

  return { success: deleted, skillName, targetDir: resolvedDir };
}

export async function exportSkillZip(skillPath) {
  const zip = new AdmZip();
  const stat = await fs.stat(skillPath);

  if (stat.isDirectory()) {
    zip.addLocalFolder(skillPath, path.basename(skillPath));
  } else {
    zip.addLocalFile(skillPath);
  }

  return zip.toBuffer();
}
