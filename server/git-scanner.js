import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import AdmZip from 'adm-zip';
import { parseFrontmatter } from './parser.js';
import { ensureTargetDirectory } from './agents.js';

const execFileAsync = promisify(execFile);

function sanitizeName(raw, fallback) {
  const cleaned = String(raw || fallback || 'skill')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'skill';
}

function extractFallbackDesc(body) {
  if (!body) return 'AI skill package';
  const line = body
    .split('\n')
    .map((l) => l.trim())
    .find((l) => l && !l.startsWith('#') && !l.startsWith('---'));
  if (!line) return 'AI skill package';
  return line.length > 200 ? line.slice(0, 197) + '...' : line;
}

/**
 * Clone a Git repository (shallow) and discover every SKILL.md package inside it,
 * naming each skill from its SKILL.md frontmatter `name` (or parent directory).
 */
export async function scanGitRepository(repoUrl) {
  const trimmed = String(repoUrl || '').trim();
  if (!trimmed) {
    throw new Error('Git repository URL is required.');
  }
  if (!/^(https?:\/\/|git@)/i.test(trimmed)) {
    throw new Error('Git repository URL must start with https://, http://, or git@.');
  }

  const tempDir = path.join(os.tmpdir(), `skilldock-git-${Date.now()}-${Math.round(Math.random() * 1e6)}`);
  await fs.mkdir(tempDir, { recursive: true });

  try {
    await execFileAsync('git', ['clone', '--depth', '1', trimmed, tempDir], {
      timeout: 180000,
      maxBuffer: 10 * 1024 * 1024
    });
  } catch (err) {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
    throw new Error(`Failed to clone repository: ${err.message}`);
  }

  const skillsMap = new Map();

  async function walk(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase() === 'skill.md') {
        try {
          const content = await fs.readFile(fullPath, 'utf8');
          const { frontmatter, body } = parseFrontmatter(content);
          const rawName = frontmatter.name || path.basename(dir);
          const safeId = sanitizeName(rawName, path.basename(dir));
          if (!skillsMap.has(safeId)) {
            skillsMap.set(safeId, {
              id: safeId,
              name: safeId,
              displayName: String(rawName),
              description: frontmatter.description || extractFallbackDesc(body),
              version: frontmatter.version || '1.0.0',
              author: frontmatter.author || 'Git Repo',
              tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
              sourceType: 'directory',
              sourcePath: dir,
              relPath: path.relative(tempDir, dir).replace(/\\/g, '/') || '.'
            });
          }
        } catch {
          // Skip unreadable SKILL.md
        }
      }
    }
  }

  await walk(tempDir);

  const skills = Array.from(skillsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  return {
    repoUrl: trimmed,
    tempDir,
    totalCount: skills.length,
    skills
  };
}

/**
 * Inspect a ZIP archive for all SKILL.md packages inside it,
 * naming each skill from its SKILL.md frontmatter `name`.
 */
export function inspectMultiSkillZip(zipPath) {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();
  const skillMdEntries = entries.filter(
    (e) => !e.isDirectory && path.posix.basename(e.entryName.replace(/\\/g, '/')).toLowerCase() === 'skill.md'
  );

  const skillsMap = new Map();
  for (const entry of skillMdEntries) {
    const normEntry = entry.entryName.replace(/\\/g, '/');
    const skillDirInZip = path.posix.dirname(normEntry);
    const parentFolderName = skillDirInZip === '.' ? path.basename(zipPath, '.zip') : path.posix.basename(skillDirInZip);
    const content = zip.readAsText(entry);
    const { frontmatter, body } = parseFrontmatter(content);
    const rawName = frontmatter.name || parentFolderName;
    const safeId = sanitizeName(rawName, parentFolderName);

    if (!skillsMap.has(safeId)) {
      skillsMap.set(safeId, {
        id: safeId,
        name: safeId,
        displayName: String(rawName),
        description: frontmatter.description || extractFallbackDesc(body),
        version: frontmatter.version || '1.0.0',
        author: frontmatter.author || 'ZIP Archive',
        tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
        sourceType: 'zip-entry',
        zipPath,
        skillDirInZip,
        relPath: skillDirInZip
      });
    }
  }

  const skills = Array.from(skillsMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  return {
    zipPath,
    totalCount: skills.length,
    skills
  };
}

/**
 * Extract and install a single approved skill folder from inside a multi-skill ZIP.
 */
export async function installZipSubSkill({ zipPath, skillDirInZip, skillName, targetDirectory, overwrite = true }) {
  await ensureTargetDirectory(targetDirectory);
  const finalName = sanitizeName(skillName, path.posix.basename(skillDirInZip));
  const destPath = path.join(targetDirectory, finalName);

  const exists = await fs.access(destPath).then(() => true).catch(() => false);
  if (exists) {
    if (!overwrite) {
      throw new Error(`Skill "${finalName}" already exists in ${targetDirectory}.`);
    }
    await fs.rm(destPath, { recursive: true, force: true });
  }
  await fs.mkdir(destPath, { recursive: true });

  const zip = new AdmZip(zipPath);
  const prefix = skillDirInZip === '.' ? '' : `${skillDirInZip.replace(/\/+$/, '')}/`;
  let filesCount = 0;

  for (const entry of zip.getEntries()) {
    if (entry.isDirectory) continue;
    const norm = entry.entryName.replace(/\\/g, '/');
    if (prefix && !norm.startsWith(prefix)) continue;

    const rel = prefix ? norm.slice(prefix.length) : norm;
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) continue;

    const fullDest = path.join(destPath, rel);
    await fs.mkdir(path.dirname(fullDest), { recursive: true });
    await fs.writeFile(fullDest, entry.getData());
    filesCount++;
  }

  return {
    success: true,
    name: finalName,
    installedPath: destPath,
    targetDirectory,
    filesCount
  };
}
