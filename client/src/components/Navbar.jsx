import React from 'react';
import { Search, RefreshCw, Sun, Moon, LogOut, LogIn } from 'lucide-react';

export default function Navbar({
  workspaceTitle = 'Overview',
  connectedAgentsCount = 0,
  loading = false,
  onSyncAll,
  onOpenPalette,
  theme = 'noir',
  onChangeTheme,
  authSession,
  onSignOut,
}) {
  const isGuest = authSession?.mode === 'guest';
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
        <button
          type="button"
          onClick={(e) => {
            const nextTheme = theme === 'noir' ? 'porcelain' : 'noir';
            const rect = e.currentTarget.getBoundingClientRect();
            const x = e.clientX || rect.left + rect.width / 2;
            const y = e.clientY || rect.top + rect.height / 2;
            onChangeTheme?.(nextTheme, { x, y });
          }}
          aria-label={theme === 'noir' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'noir' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite transition-colors duration-quiet-snap"
        >
          {theme === 'noir' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span className="font-label text-label-md">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
              <span className="font-label text-label-md">Dark</span>
            </>
          )}
        </button>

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

        {authSession && (
          <button
            type="button"
            onClick={onSignOut}
            title={isGuest ? 'Sign in or create account' : `Signed in as ${authSession.name} — Sign out`}
            aria-label={isGuest ? 'Sign in' : 'Sign out'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface border border-hairline hover:bg-surface-subtle text-graphite transition-colors duration-quiet-snap"
          >
            {isGuest ? (
              <>
                <LogIn className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-label-md">Sign In</span>
              </>
            ) : (
              <>
                <LogOut className="w-3.5 h-3.5 text-stone-grey" aria-hidden="true" />
                <span className="hidden sm:inline font-label text-label-md">Sign Out</span>
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
