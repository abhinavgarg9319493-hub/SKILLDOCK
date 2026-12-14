import { exec } from 'child_process';
import path from 'path';
import os from 'os';

/**
 * Opens a directory or file in the native operating system file manager
 */
export function openInExplorer(targetPath) {
  return new Promise((resolve, reject) => {
    const resolved = path.resolve(targetPath);
    let command = '';

    if (process.platform === 'win32') {
      command = `explorer.exe "${resolved}"`;
    } else if (process.platform === 'darwin') {
      command = `open "${resolved}"`;
    } else {
      command = `xdg-open "${resolved}"`;
    }

    exec(command, (err) => {
      // On Windows, explorer often exits with code 1 even when succeeding
      if (err && process.platform !== 'win32') {
        reject(err);
      } else {
        resolve({ success: true, path: resolved });
      }
    });
  });
}
