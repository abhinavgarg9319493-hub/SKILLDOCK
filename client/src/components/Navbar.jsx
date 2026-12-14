import React from 'react';
import { Search, RefreshCw } from 'lucide-react';

export default function Navbar({
  workspaceTitle = 'Overview',
  connectedAgentsCount = 0,
  loading = false,
  onSyncAll,
  onOpenPalette,
  theme = 'porcelain',
  onChangeTheme,
}) {
  return (
    <header className="h-[52px] shrink-0 bg-surface border-b border-hairline px-6 py-2 flex items-center justify-between gap-4">
      {/* Left: Workspace Breadcrumb & Tagline */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-label text-label-lg text-graphite">SkillDock</span>
        <span className="text-hairline-strong">/</span>
        <span className="font-label text-label-lg text-primary truncate">{workspaceTitle}</span>
        <span className="hidden xl:inline text-hairline-strong">·</span>
        <span className="hidden xl:inline font-body text-body-sm text-stone-grey truncate">
          Every Agent. Every Skill. One Dock.
        </span>
      </div>

      {/* Center: Command Palette Trigger */}
      <button
        type="button"
        onClick={onOpenPalette}
        className="hidden md:flex items-center justify-between gap-8 px-3 py-1.5 rounded bg-surface-subtle border border-hairline hover:border-hairline-strong text-stone-grey hover:text-graphite transition-colors duration-quiet-snap min-w-[280px]"
      >
        <span className="flex items-center gap-2">
          <Search className="w-4 h-4" aria-hidden="true" />
          <span className="font-body text-body-sm">Jump to workspace, skill, or agent...</span>
        </span>
        <span className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface border border-hairline text-stone-grey">
          ⌘K
        </span>
      </button>

      {/* Right: Theme Toggle, Connected Status & Global Sync */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className="hidden sm:flex items-center p-0.5 rounded bg-surface-subtle border border-hairline"
          role="group"
          aria-label="Theme"
        >
          <button
            type="button"
            onClick={() => onChangeTheme?.('porcelain')}
            className={`px-2 py-0.5 rounded-sm font-label text-label-sm transition-colors duration-quiet-snap ${
              theme === 'porcelain'
                ? 'bg-surface text-graphite editorial-shadow'
                : 'text-stone-grey hover:text-graphite'
            }`}
          >
            Porcelain
          </button>
          <button
            type="button"
            onClick={() => onChangeTheme?.('noir')}
            className={`px-2 py-0.5 rounded-sm font-label text-label-sm transition-colors duration-quiet-snap ${
              theme === 'noir'
                ? 'bg-surface text-graphite editorial-shadow'
                : 'text-stone-grey hover:text-graphite'
            }`}
          >
            B&amp;W
          </button>
        </div>

        <span className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-container text-on-emerald-container font-label text-label-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-muted" aria-hidden="true" />
          <span>{connectedAgentsCount} Agents Connected</span>
        </span>

        <button
          type="button"
          disabled={loading}
          onClick={onSyncAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite transition-colors duration-quiet-snap disabled:opacity-50"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-primary ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span className="font-label text-label-md">{loading ? 'Syncing...' : 'Sync All'}</span>
        </button>
      </div>
    </header>
  );
}
