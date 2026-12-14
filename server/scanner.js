import fs from 'fs/promises';
import path from 'path';
import { inspectSkillSource } from './parser.js';

/**
 * Scans a directory for skill folders, zip files, and single files
 */
export async function scanSourceDirectory(directoryPath, targetDir = '') {
  const resolvedDir = path.resolve(directoryPath);
  const items = [];

  try {
    const entries = await fs.readdir(resolvedDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(resolvedDir, entry.name);

      // Skip node_modules, .git, and skill-installer itself
      if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'skill-installer') {
        continue;
      }

      if (entry.isDirectory()) {
        try {
          const inspected = await inspectSkillSource(fullPath);
          const isInstalled = targetDir ? await checkIfInstalled(targetDir, inspected.name, inspected.id) : false;
          items.push({
            ...inspected,
            isInstalled
          });
        } catch {
          // Skip folders that can't be read
        }
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (ext === '.zip' || ext === '.md' || ext === '.txt') {
          try {
            const inspected = await inspectSkillSource(fullPath);
            const isInstalled = targetDir ? await checkIfInstalled(targetDir, inspected.name, inspected.id) : false;
            items.push({
              ...inspected,
              isInstalled
            });
          } catch {
            // Skip unreadable files
          }
        }
      }
    }
  } catch (err) {
    throw new Error(`Failed to scan directory ${resolvedDir}: ${err.message}`);
  }

  // Sort items: folders first, then zips, then files, alphabetically
  items.sort((a, b) => {
    if (a.sourceType === b.sourceType) {
      return a.name.localeCompare(b.name);
    }
    const order = { directory: 1, zip: 2, file: 3 };
    return (order[a.sourceType] || 4) - (order[b.sourceType] || 4);
  });

  return {
    scannedPath: resolvedDir,
    totalCount: items.length,
    items
  };
}

async function checkIfInstalled(targetDir, name, id) {
  if (!targetDir) return false;
  try {
    const candidates = [
      path.join(targetDir, name),
      path.join(targetDir, id),
      path.join(targetDir, `${name}.mdc`),
      path.join(targetDir, `${id}.mdc`)
    ];
    for (const cand of candidates) {
      try {
        await fs.access(cand);
        return true;
      } catch {
        // continue
      }
    }
    return false;
  } catch {
    return false;
  }
}
