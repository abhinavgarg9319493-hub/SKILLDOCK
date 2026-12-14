import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Eye, Download, Trash2, Copy, Check, FolderOpen } from 'lucide-react';
import { animate } from 'animejs';
import { EASE, animateEnter, prefersReducedMotion } from '../utils/motion';
import { getSkillTargets, toggleSkillTarget } from '../services/api';

export default function InstalledSkillsView({
  targetAgentName,
  targetDirectory,
  skills = [],
  categories = [],
  loading,
  agents = [],
  selectedAgentId,
  selectedAgentIds = [],
  multiTargetMode = false,
  scope = 'global',
  customPath = '',
  workspaceDir = '',
  onPreview,
  onUninstall,
  onOpenFolder,
  onTargetsChanged,
  onNotify,
}) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSkillKey, setSelectedSkillKey] = useState(null);
  const [deletingName, setDeletingName] = useState(null);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(60);
  const [dockedTargets, setDockedTargets] = useState({});
  const [togglingAgentId, setTogglingAgentId] = useState(null);

  const sentinelRef = useRef(null);
  const inspectorRef = useRef(null);
  const copyBtnRef = useRef(null);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.slashCommand && item.slashCommand.toLowerCase().includes(q)) ||
        (item.description && item.description.toLowerCase().includes(q));
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }, [skills, search, selectedCategory]);

  useEffect(() => {
    setVisibleLimit(60);
  }, [search, selectedCategory, targetAgentName]);

  const visibleSkills = useMemo(
    () => filteredSkills.slice(0, visibleLimit),
    [filteredSkills, visibleLimit]
  );

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || visibleLimit >= filteredSkills.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleLimit((prev) => Math.min(prev + 60, filteredSkills.length));
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleLimit, filteredSkills.length]);

  const activeSkill = useMemo(() => {
    if (filteredSkills.length === 0) return null;
    const found = filteredSkills.find((s) => (s.installedPath || s.name) === selectedSkillKey);
    return found || filteredSkills[0];
  }, [filteredSkills, selectedSkillKey]);

  useEffect(() => {
    if (!activeSkill) return;
    let cancelled = false;
    getSkillTargets(activeSkill.name, scope, customPath, workspaceDir)
      .then((res) => {
        if (!cancelled && res.targets) setDockedTargets(res.targets);
      })
      .catch(() => {});
    const stop = animateEnter(inspectorRef.current, {
      opacity: [0.55, 1],
      translateX: [6, 0],
      translateY: [0, 0],
      duration: 160,
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [activeSkill?.installedPath, activeSkill?.name, scope, customPath, workspaceDir]);

  const handleToggleTargetCheckbox = async (agent) => {
    if (!activeSkill || togglingAgentId) return;
    const nextDocked = !Boolean(dockedTargets[agent.id]);
    setTogglingAgentId(agent.id);
    try {
      await toggleSkillTarget({
        skillName: activeSkill.name,
        sourcePath: activeSkill.installedPath,
        agentId: agent.id,
        scope,
        customPath: agent.id === 'custom' ? customPath : '',
        workspaceDir,
        docked: nextDocked,
      });
      setDockedTargets((prev) => ({ ...prev, [agent.id]: nextDocked }));
      onNotify?.(
        nextDocked
          ? `Docked "${activeSkill.name}" to ${agent.name}`
          : `Removed "${activeSkill.name}" from ${agent.name}`
      );
      onTargetsChanged?.();
    } catch (err) {
      onNotify?.(`Target sync failed: ${err.message}`, 'error');
    } finally {
      setTogglingAgentId(null);
    }
  };

  const handleCopyCommand = (cmd) => {
    navigator.clipboard.writeText(cmd);
    setCopiedCmd(true);
    if (!prefersReducedMotion() && copyBtnRef.current) {
      animate(copyBtnRef.current, { scale: [0.92, 1.06, 1], duration: 200, ease: EASE.overshoot });
    }
    setTimeout(() => setCopiedCmd(false), 1800);
  };

  const handleExportZip = (skillPath, name) => {
    const url = `/api/skills/export?skillPath=${encodeURIComponent(skillPath)}`;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const confirmUninstall = async (skill) => {
    if (window.confirm(`Uninstall "${skill.name}" from ${targetAgentName}?`)) {
      setDeletingName(skill.name);
      try {
        await onUninstall(skill.name);
      } finally {
        setDeletingName(null);
      }
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const activeTargets = multiTargetMode ? selectedAgentIds : [selectedAgentId];

  return (
    <section className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <h1 className="font-display text-display-md text-graphite">My Skills — {targetAgentName}</h1>
          <p className="font-body text-body-md text-stone-grey mt-1">
            {skills.length} skills active on <code className="font-mono text-primary">/</code> in {targetAgentName}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {targetDirectory && onOpenFolder && (
            <button
              type="button"
              onClick={() => onOpenFolder(targetDirectory)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite font-label text-label-sm transition-colors duration-quiet-snap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-primary" />
              <span>Open Folder</span>
            </button>
          )}
        </div>
      </div>

      {/* Search & Category Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-stone-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by /slash command, name, or topic..."
            className="w-full bg-surface border border-hairline rounded pl-9 pr-3 py-1.5 font-body text-body-sm text-graphite focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors duration-quiet-snap ${
              selectedCategory === 'All'
                ? 'bg-graphite text-surface'
                : 'bg-surface border border-hairline text-stone-grey hover:text-graphite'
            }`}
          >
            All ({skills.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.name}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`px-3 py-1 rounded-full font-label text-label-sm transition-colors duration-quiet-snap ${
                selectedCategory === cat.name
                  ? 'bg-graphite text-surface'
                  : 'bg-surface border border-hairline text-stone-grey hover:text-graphite'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Asymmetrical 8/4 Split: Skill List + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-surface border border-hairline rounded-md editorial-shadow divide-y divide-hairline max-h-[600px] overflow-y-auto porcelain-scroll">
          {loading ? (
            <div className="p-10 text-center font-body text-body-sm text-stone-grey">
              Loading active skills...
            </div>
          ) : visibleSkills.length === 0 ? (
            <div className="p-10 text-center font-body text-body-sm text-stone-grey">
              No matching skills found.
            </div>
          ) : (
            <>
              {visibleSkills.map((item) => {
                const key = item.installedPath || item.name;
                const isSelected = activeSkill && (activeSkill.installedPath || activeSkill.name) === key;
                const cmd = item.slashCommand || `/${item.name}`;

                return (
                  <div
                    key={key}
                    onClick={() => setSelectedSkillKey(key)}
                    className={`px-4 py-3 flex items-center justify-between gap-4 cursor-pointer transition-colors duration-quiet-snap ${
                      isSelected ? 'bg-primary-container/45' : 'hover:bg-surface-subtle'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-label text-label-lg text-graphite">{item.name}</span>
                        <code className="font-mono text-mono-sm text-primary">{cmd}</code>
                        <span className="font-mono text-mono-sm text-stone-grey">{formatSize(item.size)}</span>
                      </div>
                      <p className="font-body text-body-sm text-stone-grey mt-0.5 truncate max-w-xl">
                        {item.description || 'Docked skill definition'}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-container text-on-emerald-container font-label text-label-sm shrink-0">
                      Enabled
                    </span>
                  </div>
                );
              })}

              {visibleLimit < filteredSkills.length && (
                <div ref={sentinelRef} className="p-3 text-center bg-surface-subtle">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => Math.min(prev + 80, filteredSkills.length))}
                    className="font-label text-label-sm text-primary hover:underline"
                  >
                    Show more ({visibleLimit} of {filteredSkills.length})
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Inspector */}
        <aside className="lg:col-span-4 bg-surface border border-hairline rounded-md p-5 editorial-shadow">
          {activeSkill ? (
            <div ref={inspectorRef} className="flex flex-col gap-4">
              <div className="border-b border-hairline pb-3">
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-mono-md text-primary">
                    {activeSkill.slashCommand || `/${activeSkill.name}`}
                  </code>
                  <button
                    ref={copyBtnRef}
                    type="button"
                    onClick={() => handleCopyCommand(activeSkill.slashCommand || `/${activeSkill.name}`)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-surface-subtle border border-hairline text-stone-grey hover:text-graphite font-label text-label-sm transition-colors duration-quiet-snap"
                  >
                    {copiedCmd ? <Check className="w-3 h-3 text-emerald-muted" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCmd ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <h3 className="font-headline text-headline-lg text-graphite mt-1">{activeSkill.name}</h3>
                <p className="font-body text-body-sm text-stone-grey mt-1">
                  {activeSkill.description || 'Active skill module docked in target agent runtime.'}
                </p>
              </div>

              {/* Agent Assignment Checkboxes */}
              <div>
                <div className="font-label text-label-sm text-stone-grey mb-2">Assigned Agents</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {agents.slice(0, 8).map((ag) => {
                    const isChecked =
                      dockedTargets[ag.id] !== undefined
                        ? Boolean(dockedTargets[ag.id])
                        : activeTargets.includes(ag.id);
                    const isBusy = togglingAgentId === ag.id;
                    return (
                      <label
                        key={ag.id}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded border font-label text-label-sm cursor-pointer transition-colors duration-quiet-snap ${
                          isChecked
                            ? 'bg-primary-container/50 border-primary/40 text-graphite'
                            : 'bg-surface-subtle border-hairline text-stone-grey hover:text-graphite'
                        } ${isBusy ? 'opacity-60 pointer-events-none' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          disabled={isBusy}
                          onChange={() => handleToggleTargetCheckbox(ag)}
                          className="rounded-sm border-hairline-strong text-primary focus:ring-0 cursor-pointer"
                        />
                        <span className="truncate">{ag.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-hairline">
                <button
                  type="button"
                  onClick={() => onPreview(activeSkill.installedPath)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-surface-subtle hover:bg-surface-hover border border-hairline text-graphite font-label text-label-sm transition-colors duration-quiet-snap"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleExportZip(activeSkill.installedPath, activeSkill.name)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-surface-subtle hover:bg-surface-hover border border-hairline text-primary font-label text-label-sm transition-colors duration-quiet-snap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>
                <button
                  type="button"
                  disabled={deletingName === activeSkill.name}
                  onClick={() => confirmUninstall(activeSkill)}
                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-danger-container/60 hover:bg-danger-container text-on-danger-container font-label text-label-sm transition-colors duration-quiet-snap disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{deletingName === activeSkill.name ? '...' : 'Remove'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="py-8 text-center font-body text-body-sm text-stone-grey">
              Select a skill to inspect its manifest and agent assignments.
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
