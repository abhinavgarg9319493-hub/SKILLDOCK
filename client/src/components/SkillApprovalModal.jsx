import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Search, CheckSquare, Square, FolderGit2, FileArchive, Loader2, ShieldCheck } from 'lucide-react';
import { animateModalEnter } from '../utils/motion';

export default function SkillApprovalModal({
  payload,
  targetAgents,
  onClose,
  onApproveInstall
}) {
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [overwrite, setOverwrite] = useState(true);
  const [installing, setInstalling] = useState(false);
  const backdropRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!payload) return;
    return animateModalEnter(backdropRef.current, panelRef.current);
  }, [payload]);

  const skills = payload?.skills || [];

  const getSkillKey = (skill, idx) =>
    skill.skillDirInZip || skill.relPath || skill.sourcePath || `${skill.name}-${idx}`;

  useEffect(() => {
    if (!payload?.skills) {
      setSelectedIds(new Set());
      return;
    }
    const allKeys = new Set(payload.skills.map((s, idx) => getSkillKey(s, idx)));
    setSelectedIds(allKeys);
    setSearch('');
  }, [payload]);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills
      .map((skill, idx) => ({ skill, key: getSkillKey(skill, idx) }))
      .filter(({ skill }) => {
        if (!q) return true;
        return (
          (skill.name || '').toLowerCase().includes(q) ||
          (skill.description || '').toLowerCase().includes(q) ||
          (skill.relPath || skill.skillDirInZip || '').toLowerCase().includes(q)
        );
      });
  }, [skills, search]);

  if (!payload) return null;

  const isGit = payload.sourceKind === 'git';
  const selectedCount = selectedIds.size;

  const toggleKey = (key) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const selectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredSkills) next.add(item.key);
      return next;
    });
  };

  const deselectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const item of filteredSkills) next.delete(item.key);
      return next;
    });
  };

  const handleConfirm = async () => {
    const approved = skills.filter((s, idx) => selectedIds.has(getSkillKey(s, idx)));
    if (approved.length === 0) return;
    setInstalling(true);
    try {
      await onApproveInstall(approved, overwrite);
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div ref={backdropRef} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div ref={panelRef} className="w-full max-w-3xl max-h-[88vh] flex flex-col bg-warm-slate border border-border-bevel rounded-md shadow-2xl overflow-hidden hardware-bevel">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-bevel bg-recessed-well">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-sm bg-amber-container border border-border-amber text-phosphor-amber shrink-0">
              {isGit ? <FolderGit2 className="w-5 h-5" /> : <FileArchive className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-headline-lg text-text-cream truncate">
                APPROVE_SKILLS // {isGit ? 'GIT_REPO' : payload.fileName || 'ZIP_ARCHIVE'}
              </h2>
              <p className="text-body-sm text-text-sand truncate">
                Found {skills.length} SKILL.md {skills.length === 1 ? 'definition' : 'definitions'} • Target:{' '}
                {(targetAgents || []).map((a) => a.name).join(', ') || 'Selected Agent'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={installing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Bulk Controls */}
        <div className="px-6 py-3 border-b border-slate-800 flex flex-wrap items-center gap-3 bg-slate-900/80">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter skills by name, description, or path..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700/70 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={selectAllFiltered}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={deselectAllFiltered}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
            >
              Deselect All
            </button>
          </div>
        </div>

        {/* Skill List */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-2">
          {filteredSkills.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-400">
              No skills match "{search}".
            </div>
          ) : (
            filteredSkills.map(({ skill, key }) => {
              const checked = selectedIds.has(key);
              return (
                <label
                  key={key}
                  onClick={() => toggleKey(key)}
                  className={`flex items-start gap-3 p-3 rounded-xl border transition-colors cursor-pointer ${
                    checked
                      ? 'bg-purple-500/10 border-purple-500/40'
                      : 'bg-slate-950/50 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="pt-0.5 text-purple-400 shrink-0">
                    {checked ? <CheckSquare className="w-4 h-4" /> : <Square className="w-4 h-4 text-slate-500" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-slate-100">
                        {skill.name}
                      </span>
                      {(skill.relPath || skill.skillDirInZip) && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400 truncate max-w-[320px]">
                          {skill.relPath || skill.skillDirInZip}
                        </span>
                      )}
                    </div>
                    {skill.description && (
                      <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                        {skill.description}
                      </p>
                    )}
                  </div>
                </label>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/60 flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={overwrite}
              onChange={(e) => setOverwrite(e.target.checked)}
              className="rounded border-slate-600 bg-slate-900 text-purple-500"
            />
            Overwrite existing skills with the same name
          </label>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={installing}
              className="px-4 py-2 rounded-xl text-sm font-medium bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={installing || selectedCount === 0}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white cursor-pointer"
            >
              {installing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Installing {selectedCount}...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  Approve &amp; Install Selected ({selectedCount})
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
