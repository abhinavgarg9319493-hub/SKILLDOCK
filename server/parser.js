import fs from 'fs/promises';
import path from 'path';
import yaml from 'yaml';
import AdmZip from 'adm-zip';

/**
 * Extracts and parses YAML frontmatter from markdown text
 */
export function parseFrontmatter(content) {
  if (!content || typeof content !== 'string') {
    return { frontmatter: {}, body: '' };
  }

  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (match) {
    try {
      const parsed = yaml.parse(match[1]);
      return {
        frontmatter: parsed && typeof parsed === 'object' ? parsed : {},
        body: match[2].trim()
      };
    } catch {
      return { frontmatter: {}, body: content };
    }
  }

  return { frontmatter: {}, body: content };
}

/**
 * Parses a skill folder or file and returns metadata and preview
 */
export async function inspectSkillSource(sourcePath) {
  const stat = await fs.stat(sourcePath);
  const isDirectory = stat.isDirectory();
  const ext = path.extname(sourcePath).toLowerCase();
  const baseName = path.basename(sourcePath, ext);

  // Case 1: Zip file
  if (!isDirectory && ext === '.zip') {
    return inspectZipSkill(sourcePath);
  }

  // Case 2: Directory
  if (isDirectory) {
    return inspectDirectorySkill(sourcePath);
  }

  // Case 3: Single file
  return inspectSingleFileSkill(sourcePath);
}

/**
 * Inspect a skill directory
 */
export async function inspectDirectorySkill(dirPath) {
  const baseName = path.basename(dirPath);
  let skillMdContent = '';
  let skillMdPath = path.join(dirPath, 'SKILL.md');
  let hasSkillMd = false;

  try {
    skillMdContent = await fs.readFile(skillMdPath, 'utf8');
    hasSkillMd = true;
  } catch {
    // Check lowercase or alternative
    try {
      skillMdPath = path.join(dirPath, 'skill.md');
      skillMdContent = await fs.readFile(skillMdPath, 'utf8');
      hasSkillMd = true;
    } catch {
      // Look for any .md file
      try {
        const files = await fs.readdir(dirPath);
        const mdFile = files.find(f => f.toLowerCase().endsWith('.md'));
        if (mdFile) {
          skillMdPath = path.join(dirPath, mdFile);
          skillMdContent = await fs.readFile(skillMdPath, 'utf8');
          hasSkillMd = true;
        }
      } catch {
        // empty
      }
    }
  }

  const { frontmatter, body } = parseFrontmatter(skillMdContent);
  const filesList = await getFilesList(dirPath);
  const totalSize = filesList.reduce((acc, f) => acc + f.size, 0);

  const name = frontmatter.name || baseName;
  const description = frontmatter.description || extractFallbackDescription(body) || 'Custom AI skill package';

  return {
    id: name.toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    name,
    description,
    version: frontmatter.version || '1.0.0',
    tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
    author: frontmatter.author || 'User',
    sourceType: 'directory',
    sourcePath: dirPath,
    hasSkillMd,
    fileCount: filesList.length,
    size: totalSize,
    files: filesList.map(f => f.relPath),
    contentPreview: skillMdContent,
    frontmatter
  };
}

/**
 * Inspect a .zip skill archive
 */
export function inspectZipSkill(zipPath) {
  const baseName = path.basename(zipPath, '.zip');
  const zip = new AdmZip(zipPath);
  const zipEntries = zip.getEntries();

  let skillMdEntry = zipEntries.find(e => 
    !e.isDirectory && (e.entryName.toLowerCase().endsWith('skill.md') || e.name.toLowerCase() === 'skill.md')
  );

  let content = '';
  let hasSkillMd = false;

  if (skillMdEntry) {
    content = zip.readAsText(skillMdEntry);
    hasSkillMd = true;
  } else {
    // Find any markdown
    const mdEntry = zipEntries.find(e => !e.isDirectory && e.name.toLowerCase().endsWith('.md'));
    if (mdEntry) {
      content = zip.readAsText(mdEntry);
      hasSkillMd = true;
    }
  }

  const { frontmatter, body } = parseFrontmatter(content);
  const name = frontmatter.name || baseName;
  const description = frontmatter.description || extractFallbackDescription(body) || 'Zipped AI skill package';

  const files = zipEntries.filter(e => !e.isDirectory).map(e => e.entryName);
  const totalSize = zipEntries.reduce((acc, e) => acc + e.header.size, 0);

  return {
    id: name.toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    name,
    description,
    version: frontmatter.version || '1.0.0',
    tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
    author: frontmatter.author || 'User',
    sourceType: 'zip',
    sourcePath: zipPath,
    hasSkillMd,
    fileCount: files.length,
    size: totalSize,
    files,
    contentPreview: content,
    frontmatter
  };
}

/**
 * Inspect a single file skill
 */
export async function inspectSingleFileSkill(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const baseName = path.basename(filePath, ext);
  const content = await fs.readFile(filePath, 'utf8');
  const stat = await fs.stat(filePath);

  const { frontmatter, body } = parseFrontmatter(content);
  const name = frontmatter.name || baseName;
  const description = frontmatter.description || extractFallbackDescription(body) || `Skill from ${path.basename(filePath)}`;

  return {
    id: name.toLowerCase().replace(/[^a-z0-9-_]/g, '-'),
    name,
    description,
    version: frontmatter.version || '1.0.0',
    tags: Array.isArray(frontmatter.tags) ? frontmatter.tags : [],
    author: frontmatter.author || 'User',
    sourceType: 'file',
    sourcePath: filePath,
    hasSkillMd: path.basename(filePath).toLowerCase() === 'skill.md',
    fileCount: 1,
    size: stat.size,
    files: [path.basename(filePath)],
    contentPreview: content,
    frontmatter
  };
}

/**
 * Recursively list files with relative paths and sizes
 */
async function getFilesList(dirPath, root = dirPath) {
  const entries = await fs.readdir(dirPath, { withFileTypes: true });
  let results = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results = results.concat(await getFilesList(fullPath, root));
    } else {
      const stat = await fs.stat(fullPath);
      results.push({
        relPath: path.relative(root, fullPath).replace(/\\/g, '/'),
        size: stat.size
      });
    }
  }

  return results;
}

function extractFallbackDescription(text) {
  if (!text) return '';
  const lines = text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#') && !l.startsWith('---'));
  if (lines.length > 0) {
    const firstLine = lines[0];
    return firstLine.length > 200 ? firstLine.slice(0, 197) + '...' : firstLine;
  }
  return '';
}
