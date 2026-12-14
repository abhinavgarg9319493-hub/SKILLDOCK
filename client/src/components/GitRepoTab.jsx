import React, { useState } from 'react';
import { FolderGit2, Search, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { scanGitRepo } from '../services/api';

const PRESET_REPOS = [
  {
    label: 'sickn33/agentic-awesome-skills',
    url: 'https://github.com/sickn33/agentic-awesome-skills.git'
  }
];

export default function GitRepoTab({ onSkillsScanned }) {
  const [repoUrl, setRepoUrl] = useState('');
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');

  const handleScan = async (e) => {
    e.preventDefault();
    const trimmed = repoUrl.trim();
    if (!trimmed) {
      setError('Please enter a Git repository URL.');
      return;
    }
    setError('');
    setScanning(true);
    try {
      const res = await scanGitRepo(trimmed);
      if (res.success && Array.isArray(res.skills) && res.skills.length > 0) {
        onSkillsScanned(res);
      } else {
        setError(res.error || 'No SKILL.md files found in this repository.');
      }
    } catch (err) {
      setError(err.message || 'Failed to scan Git repository.');
    } finally {
      setScanning(false);
    }
  };

  return (
    <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-300">
          <FolderGit2 className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-base font-semibold text-slate-100">
            Fetch Skills from Git Repository
          </h3>
          <p className="text-sm text-slate-400 mt-0.5">
            Shallow-clones any Git repository, discovers all <code className="text-purple-300">SKILL.md</code> files, extracts their names from frontmatter, and lets you approve which ones to install.
          </p>
        </div>
      </div>

      <form onSubmit={handleScan} className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/owner/repo.git"
              disabled={scanning}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-700/70 text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-purple-500"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {scanning ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Scanning SKILL.md...
              </>
            ) : (
              <>
                <FolderGit2 className="w-4 h-4" />
                Fetch &amp; Scan SKILL.md
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            Quick preset:
          </span>
          {PRESET_REPOS.map((preset) => (
            <button
              key={preset.url}
              type="button"
              disabled={scanning}
              onClick={() => setRepoUrl(preset.url)}
              className="text-xs px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 text-purple-300 border border-slate-700/70 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </form>
    </div>
  );
}
