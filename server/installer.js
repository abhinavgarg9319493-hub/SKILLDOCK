import fs from 'fs/promises';
import path from 'path';
import AdmZip from 'adm-zip';
import yaml from 'yaml';
import { parseFrontmatter } from './parser.js';
import { ensureTargetDirectory } from './agents.js';

/**
 * Installs a skill into the specified target directory.
 * Source can be:
 * - A directory on disk
 * - A .zip archive on disk
 * - A single file on disk
 * - Raw string content (for scratch creation)
 */
export async function installSkill({
  sourceType,      // 'directory' | 'zip' | 'file' | 'raw'
  sourcePath,      // disk path if from disk
  rawContent,      // if sourceType === 'raw'
  skillName,       // optional override name
  targetDirectory, // absolute destination folder (e.g. ~/.gemini/antigravity/skills)
  overwrite = true,
  agentFormat = 'standard' // 'standard' | 'cursor'
}) {
  await ensureTargetDirectory(targetDirectory);

  let finalName = '';
  let finalDescription = '';
  let installedPath = '';
  let filesInstalled = [];

  if (sourceType === 'directory') {
    const res = await installFromDirectory(sourcePath, targetDirectory, skillName, overwrite);
    finalName = res.name;
    finalDescription = res.description;
    installedPath = res.destPath;
    filesInstalled = res.files;
  } else if (sourceType === 'zip') {
    const res = await installFromZip(sourcePath, targetDirectory, skillName, overwrite);
    finalName = res.name;
    finalDescription = res.description;
    installedPath = res.destPath;
    filesInstalled = res.files;
  } else if (sourceType === 'file') {
    const res = await installFromSingleFile(sourcePath, targetDirectory, skillName, overwrite);
    finalName = res.name;
    finalDescription = res.description;
    installedPath = res.destPath;
    filesInstalled = res.files;
  } else if (sourceType === 'raw') {
    const res = await installFromRawContent(rawContent, targetDirectory, skillName, overwrite);
    finalName = res.name;
    finalDescription = res.description;
    installedPath = res.destPath;
    filesInstalled = res.files;
  } else {
    throw new Error(`Unsupported source type: ${sourceType}`);
  }

  // Cursor rules compatibility: If installing into .cursor/rules, also create an .mdc rule file
  if (targetDirectory.toLowerCase().includes('.cursor') && targetDirectory.toLowerCase().includes('rules')) {
    try {
      await createCursorRuleFile(installedPath, targetDirectory, finalName, finalDescription);
    } catch {
      // non-fatal
    }
  }

  return {
    success: true,
    name: finalName,
    description: finalDescription,
    installedPath,
    targetDirectory,
    filesCount: filesInstalled.length,
    files: filesInstalled
  };
}

/**
 * Install from local directory
 */
async function installFromDirectory(srcDir, targetDir, nameOverride, overwrite) {
  // Read SKILL.md if present
  let skillMdContent = '';
  const skillMdPath = path.join(srcDir, 'SKILL.md');
  try {
    skillMdContent = await fs.readFile(skillMdPath, 'utf8');
  } catch {
    // try lowercase
    try {
      skillMdContent = await fs.readFile(path.join(srcDir, 'skill.md'), 'utf8');
    } catch {
      // none
    }
  }

  const { frontmatter } = parseFrontmatter(skillMdContent);
  const name = sanitizeSkillName(nameOverride || frontmatter.name || path.basename(srcDir));
  const description = frontmatter.description || `Skill ${name}`;

  const destPath = path.join(targetDir, name);

  // Check if exists
  const exists = await pathExists(destPath);
  if (exists) {
    if (!overwrite) {
      throw new Error(`Skill "${name}" already exists in ${targetDir}. Enable overwrite to replace.`);
    }
    // Remove existing
    await fs.rm(destPath, { recursive: true, force: true });
  }

  // Copy directory recursively
  await copyDirectoryRecursive(srcDir, destPath);

  // If SKILL.md was missing, create a template SKILL.md
  const destSkillMd = path.join(destPath, 'SKILL.md');
  const destHasSkillMd = await pathExists(destSkillMd);
  if (!destHasSkillMd) {
    const initialContent = `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n\nSkill installed from directory.`;
    await fs.writeFile(destSkillMd, initialContent, 'utf8');
  }

  const files = await listAllFiles(destPath);

  return { name, description, destPath, files };
}

/**
 * Install from a .zip archive
 * Supports single-skill and multi-skill ZIP packages
 */
async function installFromZip(zipPath, targetDir, nameOverride, overwrite) {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();

  // Find all SKILL.md entries in the ZIP
  const skillMdEntries = entries.filter(e =>
    !e.isDirectory && (e.entryName.toLowerCase().endsWith('skill.md') || e.name.toLowerCase() === 'skill.md')
  );

  if (skillMdEntries.length === 0) {
    throw new Error('No SKILL.md files found in ZIP archive');
  }

  // Parse metadata from each SKILL.md
  const skills = [];
  for (const entry of skillMdEntries) {
    const content = zip.readAsText(entry);
    const { frontmatter, body } = parseFrontmatter(content);
    const name = frontmatter.name || path.basename(entry.entryName, '.md');
    const description = frontmatter.description || `Skill from ZIP archive`;
    skills.push({
      name,
      description,
      sourcePath: entry.entryName,
      frontmatter
    });
  }

  // If only one skill, install as before (single skill mode)
  if (skills.length === 1) {
    const skill = skills[0];
    const baseName = path.basename(zipPath, '.zip');
    const skillName = nameOverride || skill.frontmatter.name || baseName;
    const skillDescription = skill.frontmatter.description || `Skill ${skillName}`;

    const destPath = path.join(targetDir, skillName);

    const exists = await pathExists(destPath);
    if (exists) {
      if (!overwrite) {
        throw new Error(`Skill "${skillName}" already exists in ${targetDir}. Enable overwrite to replace.`);
      }
      await fs.rm(destPath, { recursive: true, force: true });
    }

    await fs.mkdir(destPath, { recursive: true });

    // Extract all non-SKILL.md entries into destPath
    for (const entry of entries) {
      if (entry.isDirectory) continue;
      if (entry.entryName.toLowerCase().endsWith('skill.md')) continue; // Skip SKILL.md, we'll write our own

      let targetRel = entry.entryName;
      // Handle single-root ZIP structure (e.g., "my-skill/SKILL.md")
      if (targetRel.startsWith('.')) continue; // Skip hidden files

      const fullTarget = path.join(destPath, targetRel);
      await fs.mkdir(path.dirname(fullTarget), { recursive: true });
      await fs.writeFile(fullTarget, entry.getData());
    }

    // Ensure SKILL.md is at root of destPath with proper metadata
    const destSkillMd = path.join(destPath, 'SKILL.md');
    const destHasSkillMd = await pathExists(destSkillMd);
    if (!destHasSkillMd) {
      const initialContent = `---\nname: ${skillName}\ndescription: ${skillDescription}\n---\n\n# ${skillName}\n\nSkill extracted from ${path.basename(zipPath)}.`;
      await fs.writeFile(destSkillMd, initialContent, 'utf8');
    }

    const files = await listAllFiles(destPath);
    return { name: skillName, description: skillDescription, installedPath: destPath, targetDirectory: targetDir, files, sourceType: 'zip', singleSkill: true };
  }

  // Multiple skills found - need to present selection UI
  // Return all detected skills for the UI to choose from
  return {
    type: 'multi-skill',
    skills: skills.map(s => ({
      name: s.name,
      description: s.description,
      sourcePath: s.sourcePath,
      frontmatter: s.frontmatter
    })),
    zipPath,
    targetDir,
    sourceType: 'zip',
    singleSkill: false
  };
}

/**
 * Install from a single file (markdown, prompt, or script)
 */
async function installFromSingleFile(filePath, targetDir, nameOverride, overwrite) {
  const content = await fs.readFile(filePath, 'utf8');
  const ext = path.extname(filePath).toLowerCase();
  const fileBase = path.basename(filePath, ext);

  const { frontmatter, body } = parseFrontmatter(content);
  const name = sanitizeSkillName(nameOverride || frontmatter.name || fileBase);
  const description = frontmatter.description || `Skill converted from ${path.basename(filePath)}`;

  const destPath = path.join(targetDir, name);

  const exists = await pathExists(destPath);
  if (exists) {
    if (!overwrite) {
      throw new Error(`Skill "${name}" already exists in ${targetDir}. Enable overwrite to replace.`);
    }
    await fs.rm(destPath, { recursive: true, force: true });
  }

  await fs.mkdir(destPath, { recursive: true });

  // Prepare standard SKILL.md content
  let finalContent = content;
  if (!frontmatter.name || !frontmatter.description) {
    const yamlHeader = yaml.stringify({
      name,
      description
    });
    finalContent = `---\n${yamlHeader}---\n\n${body || content}`;
  }

  await fs.writeFile(path.join(destPath, 'SKILL.md'), finalContent, 'utf8');

  // If the original file was not named SKILL.md (e.g. script.py), also preserve original file
  if (path.basename(filePath).toLowerCase() !== 'skill.md') {
    await fs.copyFile(filePath, path.join(destPath, path.basename(filePath)));
  }

  const files = await listAllFiles(destPath);
  return { name, description, destPath, files };
}

/**
 * Install from raw text/markdown input
 */
async function installFromRawContent(content, targetDir, nameOverride, overwrite) {
  const { frontmatter, body } = parseFrontmatter(content);
  const name = sanitizeSkillName(nameOverride || frontmatter.name || 'custom-skill');
  const description = frontmatter.description || `Custom skill ${name}`;

  const destPath = path.join(targetDir, name);

  const exists = await pathExists(destPath);
  if (exists) {
    if (!overwrite) {
      throw new Error(`Skill "${name}" already exists in ${targetDir}. Enable overwrite to replace.`);
    }
    await fs.rm(destPath, { recursive: true, force: true });
  }

  await fs.mkdir(destPath, { recursive: true });

  let finalContent = content;
  if (!frontmatter.name || !frontmatter.description) {
    const yamlHeader = yaml.stringify({
      name,
      description
    });
    finalContent = `---\n${yamlHeader}---\n\n${body || content}`;
  }

  await fs.writeFile(path.join(destPath, 'SKILL.md'), finalContent, 'utf8');
  const files = await listAllFiles(destPath);

  return { name, description, destPath, files };
}

/**
 * Compatibility helper for Cursor: creates .mdc rule file
 */
async function createCursorRuleFile(skillDirPath, targetDir, name, description) {
  const mdcPath = path.join(targetDir, `${name}.mdc`);
  const mdcContent = `---
description: ${description}
globs: *
alwaysApply: false
---

# ${name} Skill

Refer to full skill documentation and resources at \`${skillDirPath}\`.
`;
  await fs.writeFile(mdcPath, mdcContent, 'utf8');
}

/**
 * Utilities
 */
function sanitizeSkillName(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-');
}

async function pathExists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function copyDirectoryRecursive(src, dest) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      await copyDirectoryRecursive(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function listAllFiles(dir, root = dir) {
  let results = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(await listAllFiles(full, root));
    } else {
      results.push(path.relative(root, full).replace(/\\/g, '/'));
    }
  }

  return results;
}
