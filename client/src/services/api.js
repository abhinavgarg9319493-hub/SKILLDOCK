const API_BASE = '/api';

export async function getSystemPaths() {
  const res = await fetch(`${API_BASE}/system/paths`);
  if (!res.ok) throw new Error('Failed to load system paths');
  return res.json();
}

/** Returns the startup initialization report (folder creation results). */
export async function getStartupReport() {
  const res = await fetch(`${API_BASE}/startup`);
  if (!res.ok) throw new Error('Failed to load startup report');
  return res.json();
}

export async function getAgents(workspaceDir = '', customPath = '') {
  const params = new URLSearchParams();
  if (workspaceDir) params.set('workspaceDir', workspaceDir);
  if (customPath) params.set('customPath', customPath);

  const res = await fetch(`${API_BASE}/agents?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to load agents list');
  return res.json();
}

export async function getDiscoveredSkills(sourceDir = '', targetDir = '') {
  const params = new URLSearchParams();
  if (sourceDir) params.set('dir', sourceDir);
  if (targetDir) params.set('targetDir', targetDir);

  const res = await fetch(`${API_BASE}/skills/discovered?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to scan skills directory');
  return res.json();
}

export async function getInstalledSkills(agentId, scope = 'global', customPath = '', workspaceDir = '') {
  const params = new URLSearchParams();
  if (agentId) params.set('agentId', agentId);
  if (scope) params.set('scope', scope);
  if (customPath) params.set('customPath', customPath);
  if (workspaceDir) params.set('workspaceDir', workspaceDir);

  const res = await fetch(`${API_BASE}/skills/installed?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to load installed skills');
  return res.json();
}

export async function getSkillPreview(sourcePath) {
  const params = new URLSearchParams({ sourcePath });
  const res = await fetch(`${API_BASE}/skills/preview?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to load skill preview');
  return res.json();
}

export async function installSkills({ skills, targetAgents, targetDirectory, overwrite = true }) {
  const res = await fetch(`${API_BASE}/skills/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ skills, targetAgents, targetDirectory, overwrite })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to install skills');
  }
  return res.json();
}

export async function uploadAndInstallSkills(formData) {
  const res = await fetch(`${API_BASE}/skills/upload`, {
    method: 'POST',
    body: formData
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to upload and install');
  }
  return res.json();
}

export async function createSkill(payload) {
  const res = await fetch(`${API_BASE}/skills/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to create skill');
  }
  return res.json();
}

export async function uninstallSkill(payload) {
  const res = await fetch(`${API_BASE}/skills/uninstall`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to uninstall skill');
  }
  return res.json();
}

export async function scanGitRepo(repoUrl) {
  const res = await fetch(`${API_BASE}/skills/git/scan`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ repoUrl })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to scan Git repository');
  }
  return data;
}

export async function installGitSkills(payload) {
  const res = await fetch(`${API_BASE}/skills/git/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to install Git skills');
  }
  return data;
}

export async function installApprovedZipSkills(payload) {
  const res = await fetch(`${API_BASE}/skills/zip/install`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Failed to install ZIP skills');
  }
  return data;
}

export async function getSkillTargets(skillName, scope = 'global', customPath = '', workspaceDir = '') {
  const params = new URLSearchParams({ skillName, scope });
  if (customPath) params.set('customPath', customPath);
  if (workspaceDir) params.set('workspaceDir', workspaceDir);

  const res = await fetch(`${API_BASE}/skills/targets?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to check skill targets');
  return res.json();
}

export async function toggleSkillTarget(payload) {
  const res = await fetch(`${API_BASE}/skills/toggle-target`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Failed to toggle skill target');
  return data;
}

export async function getActivityLog() {
  const res = await fetch(`${API_BASE}/activity`);
  if (!res.ok) throw new Error('Failed to load activity log');
  return res.json();
}

export async function getSecurityAudit(agentId = 'antigravity', scope = 'global', customPath = '', workspaceDir = '') {
  const params = new URLSearchParams({ agentId, scope });
  if (customPath) params.set('customPath', customPath);
  if (workspaceDir) params.set('workspaceDir', workspaceDir);
  const res = await fetch(`${API_BASE}/security/audit?${params.toString()}`);
  if (!res.ok) throw new Error('Failed to run security audit');
  return res.json();
}

export async function openFolder(folderPath) {
  const res = await fetch(`${API_BASE}/open-folder`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folderPath })
  });
  if (!res.ok) throw new Error('Failed to open folder');
  return res.json();
}
