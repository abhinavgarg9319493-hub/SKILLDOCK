import React from 'react';
import {
  PanelLeft,
  Home,
  Compass,
  Layers,
  Bot,
  Code2,
  UploadCloud,
  RefreshCw,
  ShieldCheck,
  History,
  Search,
} from 'lucide-react';

export const WORKSPACE_ITEMS = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'my-skills', label: 'My Skills', icon: Layers },
  { id: 'agents', label: 'Agents', icon: Bot },
  { id: 'creator', label: 'Creator Studio', icon: Code2 },
  { id: 'import', label: 'Import & Git', icon: UploadCloud },
  { id: 'sync', label: 'Sync Center', icon: RefreshCw },
  { id: 'security', label: 'Security Center', icon: ShieldCheck },
  { id: 'activity', label: 'Activity', icon: History },
];

export const GUEST_ALLOWED_VIEWS = new Set(['overview', 'explore']);

export default function SideRail({ activeView, onSelectView, onOpenPalette, isGuest = false }) {
  const visibleItems = isGuest
    ? WORKSPACE_ITEMS.filter((item) => GUEST_ALLOWED_VIEWS.has(item.id))
    : WORKSPACE_ITEMS;

  return (
    <aside
      aria-label="Primary navigation"
      className="w-14 shrink-0 bg-surface border-r border-hairline flex flex-col items-center justify-between py-4 z-20"
    >
      <div className="flex flex-col items-center gap-4">
        {/* App Mark */}
        <button
          type="button"
          onClick={() => onSelectView('overview')}
          aria-label="SkillDock Home"
          className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center editorial-shadow transition-transform duration-quiet-snap active:scale-95"
        >
          <PanelLeft className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Primary Workspace Icons */}
        <nav className="flex flex-col items-center gap-1" aria-label="Workspaces">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`relative w-10 h-10 rounded flex items-center justify-center transition-colors duration-quiet-snap ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-stone-grey hover:text-graphite hover:bg-surface-subtle'
                }`}
              >
                <Icon className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Utility */}
      <div className="flex flex-col items-center gap-1">
        <button
          type="button"
          onClick={onOpenPalette}
          title="Command Palette (Ctrl+K)"
          aria-label="Command Palette"
          className="w-10 h-10 rounded flex items-center justify-center text-stone-grey hover:text-graphite hover:bg-surface-subtle transition-colors duration-quiet-snap"
        >
          <Search className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
