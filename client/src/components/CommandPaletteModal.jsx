import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { WORKSPACE_ITEMS, GUEST_ALLOWED_VIEWS } from './SideRail';
import { animateModalEnter } from '../utils/motion';

export default function CommandPaletteModal({
  isOpen,
  onClose,
  onNavigate,
  skills = [],
  onSelectSkill,
  isGuest = false,
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const backdropRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const stop = animateModalEnter(backdropRef.current, panelRef.current);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [isOpen]);

  const matchedWorkspaces = useMemo(() => {
    const q = query.trim().toLowerCase();
    const baseItems = isGuest
      ? WORKSPACE_ITEMS.filter((item) => GUEST_ALLOWED_VIEWS.has(item.id))
      : WORKSPACE_ITEMS;
    return baseItems.filter(
      (item) => !q || item.label.toLowerCase().includes(q)
    );
  }, [query, isGuest]);

  const matchedSkills = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return skills
      .filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          (s.slashCommand && s.slashCommand.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [skills, query]);

  if (!isOpen) return null;

  return (
    <div
      ref={backdropRef}
      onClick={(e) => {
        if (e.target === backdropRef.current) onClose();
      }}
      className="fixed inset-0 z-50 bg-graphite/25 flex items-start justify-center pt-24 px-4"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette"
        className="w-full max-w-lg bg-surface border border-hairline rounded-lg modal-shadow overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-hairline flex items-center gap-2">
          <Search className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a workspace, skill, or /slash command..."
            className="w-full bg-transparent border-0 p-0 font-body text-body-md text-graphite placeholder:text-stone-muted focus:outline-none focus:ring-0"
          />
          <button
            type="button"
            onClick={onClose}
            className="font-mono text-mono-sm px-1.5 py-0.5 rounded-sm bg-surface-subtle border border-hairline text-stone-grey hover:text-graphite"
          >
            ESC
          </button>
        </div>

        <ul className="p-2 divide-y divide-hairline max-h-72 overflow-y-auto porcelain-scroll">
          {matchedWorkspaces.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onNavigate(item.id);
                  onClose();
                }}
                className="w-full text-left px-3 py-2 rounded hover:bg-surface-subtle font-body text-body-md text-graphite flex items-center justify-between transition-colors duration-quiet-snap"
              >
                <span>Go to {item.label}</span>
                <span className="font-mono text-mono-sm text-stone-grey">Workspace</span>
              </button>
            </li>
          ))}

          {matchedSkills.map((skill) => (
            <li key={skill.installedPath || skill.name}>
              <button
                type="button"
                onClick={() => {
                  onSelectSkill?.(skill);
                  onClose();
                }}
                className="w-full text-left px-3 py-2 rounded hover:bg-surface-subtle font-body text-body-md text-graphite flex items-center justify-between gap-3 transition-colors duration-quiet-snap"
              >
                <span className="truncate">{skill.name}</span>
                <code className="font-mono text-mono-sm text-primary shrink-0">
                  {skill.slashCommand || `/${skill.name}`}
                </code>
              </button>
            </li>
          ))}

          {matchedWorkspaces.length === 0 && matchedSkills.length === 0 && (
            <li className="px-3 py-4 text-center font-body text-body-sm text-stone-grey">
              No matching workspaces or skills.
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
