import React, { useState } from 'react';
import { FileSearch, FolderCheck, CheckCircle2, Download, AlertCircle, Eye, ArrowRight } from 'lucide-react';

export default function PathInputTab({
  targetAgentName,
  targetDirectory,
  onInspectPath,
  onInstallPath,
  onPreview
}) {
  const [inputPath, setInputPath] = useState('');
  const [inspectedSkill, setInspectedSkill] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [overwrite, setOverwrite] = useState(true);
  const [installing, setInstalling] = useState(false);

  const handleInspect = async (e) => {
    if (e) e.preventDefault();
    if (!inputPath.trim()) return;

    setLoading(true);
    setError('');
    setInspectedSkill(null);

    try {
      const data = await onInspectPath(inputPath.trim());
      setInspectedSkill(data);
    } catch (err) {
      setError(err.message || 'Failed to inspect path');
    } finally {
      setLoading(false);
    }
  };

  const handleInstall = async () => {
    if (!inspectedSkill) return;
    setInstalling(true);
    try {
      await onInstallPath(inspectedSkill, overwrite);
      setInspectedSkill(null);
      setInputPath('');
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="p-5 rounded-2xl bg-[#111827]/80 border border-slate-800 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileSearch className="w-4 h-4 text-cyan-400" />
            Install from Absolute Disk Path
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Enter the path to any skill folder, <span className="font-mono text-cyan-300">.zip</span> archive, or markdown file on your computer.
          </p>
        </div>

        <form onSubmit={handleInspect} className="space-y-3">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputPath}
              onChange={(e) => setInputPath(e.target.value)}
              placeholder="e.g. C:\path\to\my-skill or D:\downloads\framework.zip"
              className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 font-mono focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={loading || !inputPath.trim()}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-colors duration-detent disabled:opacity-50 flex items-center gap-1.5 shrink-0"
            >
              {loading ? (
                <div className="w-3.5 h-3.5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <FileSearch className="w-3.5 h-3.5" />
              )}
              <span>Inspect Path</span>
            </button>
          </div>
        </form>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Inspected Details Card */}
        {inspectedSkill && (
          <div className="p-4 rounded-xl bg-slate-900 border border-cyan-500/30 space-y-3 shadow-lg">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center space-x-2">
                  <h4 className="font-bold text-sm text-white">{inspectedSkill.name}</h4>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 uppercase">
                    {inspectedSkill.sourceType}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">{inspectedSkill.description}</p>
              </div>

              <button
                onClick={() => onPreview(inspectedSkill.sourcePath)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors duration-detent"
                title="Preview full SKILL.md"
              >
                <Eye className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center space-x-4 text-[11px] text-slate-400 font-mono">
              <span>Files: {inspectedSkill.fileCount}</span>
              <span>•</span>
              <span>SKILL.md: {inspectedSkill.hasSkillMd ? 'Detected' : 'Will be created'}</span>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
              <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={overwrite}
                  onChange={(e) => setOverwrite(e.target.checked)}
                  className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-0"
                />
                <span>Overwrite existing</span>
              </label>

              <button
                onClick={handleInstall}
                disabled={installing}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-md shadow-cyan-500/20 transition-colors duration-detent flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Install to {targetAgentName}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
