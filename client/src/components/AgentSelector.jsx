import React from 'react';
import { FolderOpen, Check } from 'lucide-react';

export default function AgentSelector({
  agents,
  selectedAgentId,
  onSelectAgent,
  scope,
  onChangeScope,
  workspaceDir,
  onChangeWorkspaceDir,
  customPath,
  onChangeCustomPath,
  multiTargetMode,
  onToggleMultiTargetMode,
  selectedAgentIds,
  onToggleAgentInMulti,
  onOpenFolder,
  targetDirectory,
}) {
  return (
    <section className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <h1 className="font-display text-display-md text-graphite">Connected AI Agents</h1>
          <p className="font-body text-body-md text-stone-grey mt-1">
            Configure target directories, deployment scope, and multi-agent broadcast assignments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Scope Switcher */}
          <div className="inline-flex p-1 rounded bg-surface border border-hairline editorial-shadow">
            <button
              type="button"
              onClick={() => onChangeScope('global')}
              className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors duration-quiet-snap ${
                scope === 'global'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-stone-grey hover:text-graphite'
              }`}
            >
              Global (User)
            </button>
            <button
              type="button"
              onClick={() => onChangeScope('workspace')}
              className={`px-3 py-1 rounded-sm font-label text-label-sm transition-colors duration-quiet-snap ${
                scope === 'workspace'
                  ? 'bg-primary-container text-on-primary-container'
                  : 'text-stone-grey hover:text-graphite'
              }`}
            >
              Workspace (Project)
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleMultiTargetMode}
            className={`px-3 py-1.5 rounded border font-label text-label-sm transition-colors duration-quiet-snap ${
              multiTargetMode
                ? 'bg-primary text-on-primary border-primary'
                : 'bg-surface border-hairline text-graphite hover:bg-surface-subtle'
            }`}
          >
            {multiTargetMode ? `Broadcast ON (${selectedAgentIds.length})` : 'Multi-Agent Broadcast: OFF'}
          </button>
        </div>
      </div>

      {/* Agents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {agents.map((agent) => {
          const isSelected = multiTargetMode
            ? selectedAgentIds.includes(agent.id)
            : selectedAgentId === agent.id;
          const count = scope === 'global' ? agent.globalCount : agent.workspaceCount;
          const isDetected = scope === 'global' ? agent.globalExists : agent.workspaceExists;
          const pathStr =
            agent.id === 'custom'
              ? customPath || 'Specify custom folder below'
              : scope === 'workspace'
              ? agent.workspacePath || 'Workspace path'
              : agent.globalPath || agent.subtitle;

          return (
            <button
              key={agent.id}
              type="button"
              onClick={() => {
                if (multiTargetMode) {
                  onToggleAgentInMulti(agent.id);
                } else {
                  onSelectAgent(agent.id);
                }
              }}
              className={`card-elevate text-left bg-surface border rounded-md p-5 editorial-shadow flex items-center justify-between gap-4 transition-colors duration-quiet-snap ${
                isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-hairline hover:border-hairline-strong'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-label text-label-lg text-graphite">{agent.name}</span>
                  {isSelected && (
                    <span className="w-4 h-4 rounded-full bg-primary text-on-primary flex items-center justify-center">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="font-mono text-mono-sm text-stone-grey mt-1 truncate" title={pathStr}>
                  {pathStr}
                </div>
              </div>

              <span
                className={`px-2.5 py-1 rounded-full font-mono text-mono-sm shrink-0 tabular-nums ${
                  isDetected
                    ? 'bg-emerald-container text-on-emerald-container'
                    : 'bg-surface-subtle text-stone-grey border border-hairline'
                }`}
              >
                {count} docked
              </span>
            </button>
          );
        })}
      </div>

      {/* Path Editors & Active Target */}
      <div className="bg-surface border border-hairline rounded-md p-4 editorial-shadow space-y-3">
        {scope === 'workspace' && (
          <div>
            <label className="block font-label text-label-sm text-stone-grey mb-1">
              Project Workspace Directory
            </label>
            <input
              type="text"
              value={workspaceDir}
              onChange={(e) => onChangeWorkspaceDir(e.target.value)}
              placeholder="D:\path\to\your\project"
              className="w-full bg-surface-subtle border border-hairline rounded px-3 py-1.5 font-mono text-mono-sm text-graphite focus:outline-none focus:border-primary"
            />
          </div>
        )}

        {selectedAgentId === 'custom' && (
          <div>
            <label className="block font-label text-label-sm text-stone-grey mb-1">
              Custom Destination Directory
            </label>
            <input
              type="text"
              value={customPath}
              onChange={(e) => onChangeCustomPath(e.target.value)}
              placeholder="C:\path\to\custom\skills\folder"
              className="w-full bg-surface-subtle border border-hairline rounded px-3 py-1.5 font-mono text-mono-sm text-graphite focus:outline-none focus:border-primary"
            />
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="font-label text-label-sm text-stone-grey">Active Dock Target: </span>
            <code className="font-mono text-mono-sm text-primary break-all">
              {targetDirectory || 'Select an agent or specify a path'}
            </code>
          </div>
          {targetDirectory && (
            <button
              type="button"
              onClick={() => onOpenFolder(targetDirectory)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-subtle hover:bg-surface-hover border border-hairline text-graphite font-label text-label-sm transition-colors duration-quiet-snap"
            >
              <FolderOpen className="w-3.5 h-3.5 text-primary" />
              <span>Open Folder</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
