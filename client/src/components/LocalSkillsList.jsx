import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Eye, Download, FolderSync } from 'lucide-react';

export default function LocalSkillsList({
  skills = [],
  loading,
  targetAgentName,
  onInstallSingle,
  onInstallBatch,
  onPreview,
  sourceDir,
  onChangeSourceDir,
  onReloadSourceDir,
}) {
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [selectedIds, setSelectedIds] = useState([]);
  const [overwrite, setOverwrite] = useState(true);
  const [isInstalling, setIsInstalling] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(48);
  const sentinelRef = useRef(null);

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return skills.filter((item) => {
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description && item.description.toLowerCase().includes(q));
      const matchesType = filterType === 'all' || item.sourceType === filterType;
      return matchesSearch && matchesType;
    });
  }, [skills, search, filterType]);

  useEffect(() => {
    setVisibleLimit(48);
  }, [search, filterType]);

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
          setVisibleLimit((prev) => Math.min(prev + 48, filteredSkills.length));
        }
      },
      { rootMargin: '250px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleLimit, filteredSkills.length]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleBatchInstall = async () => {
    const selectedItems = skills.filter((s) => selectedIds.includes(s.id));
    if (selectedItems.length === 0) return;
    setIsInstalling(true);
    try {
      await onInstallBatch(selectedItems, overwrite);
    } finally {
      setIsInstalling(false);
    }
  };

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-hairline pb-4">
        <div>
          <h1 className="font-display text-display-md text-graphite">Explore Curated Library</h1>
          <p className="font-body text-body-md text-stone-grey mt-1">
            {skills.length} discovered skills on disk ready to dock into {targetAgentName}.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {['all', 'directory', 'zip'].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`px-3 py-1 rounded-full font-label text-label-md transition-colors duration-quiet-snap ${
                filterType === type
                  ? 'bg-graphite text-surface'
                  : 'bg-surface border border-hairline text-stone-grey hover:text-graphite'
              }`}
            >
              {type === 'directory' ? 'Folders' : type === 'zip' ? 'ZIPs' : 'All'}
            </button>
          ))}
        </div>
      </div>

      {/* Source Directory & Search Toolbar */}
      <div className="bg-surface border border-hairline rounded-md p-3 editorial-shadow flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-stone-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search library skills..."
            className="w-full bg-surface-subtle border border-hairline rounded pl-9 pr-3 py-1.5 font-body text-body-sm text-graphite focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <FolderSync className="w-4 h-4 text-primary shrink-0" />
          <input
            type="text"
            value={sourceDir}
            onChange={(e) => onChangeSourceDir(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onReloadSourceDir()}
            className="w-full bg-surface-subtle border border-hairline rounded px-2.5 py-1.5 font-mono text-mono-sm text-graphite focus:outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={onReloadSourceDir}
            className="px-3 py-1.5 rounded bg-surface-subtle hover:bg-surface-hover border border-hairline font-label text-label-sm text-graphite shrink-0 transition-colors duration-quiet-snap"
          >
            Rescan
          </button>
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            disabled={isInstalling}
            onClick={handleBatchInstall}
            className="px-3 py-1.5 rounded bg-primary text-on-primary font-label text-label-sm transition-colors duration-quiet-snap disabled:opacity-50"
          >
            Install Selected ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Cards Grid */}
      {loading ? (
        <div className="p-12 text-center font-body text-body-sm text-stone-grey">
          Scanning library directory...
        </div>
      ) : visibleSkills.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-hairline rounded-md font-body text-body-sm text-stone-grey">
          No matching skills found.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {visibleSkills.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <article
                  key={item.sourcePath}
                  className={`card-elevate bg-surface border rounded-md p-4 editorial-shadow flex flex-col justify-between gap-3 ${
                    isSelected ? 'border-primary' : 'border-hairline'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(item.id)}
                          className="rounded-sm border-hairline-strong text-primary focus:ring-0"
                        />
                        <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                          {item.sourceType === 'zip' ? 'ZIP' : 'Skill'}
                        </span>
                      </label>
                      {item.isInstalled && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-container text-on-emerald-container font-label text-label-sm">
                          Docked
                        </span>
                      )}
                    </div>
                    <h3 className="font-label text-label-lg text-graphite truncate" title={item.name}>
                      {item.name}
                    </h3>
                    <p className="font-body text-body-sm text-stone-grey mt-1 line-clamp-2">
                      {item.description || 'Ready to install.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-hairline">
                    <code className="font-mono text-mono-sm text-primary truncate max-w-[140px]">
                      /{item.name}
                    </code>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPreview(item.sourcePath)}
                        className="p-1.5 rounded text-stone-grey hover:text-graphite hover:bg-surface-subtle transition-colors duration-quiet-snap"
                        title="Preview"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onInstallSingle(item, overwrite)}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded bg-primary text-on-primary hover:bg-on-primary-container font-label text-label-sm transition-colors duration-quiet-snap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Install</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {visibleLimit < filteredSkills.length && (
            <div ref={sentinelRef} className="py-3 text-center">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => Math.min(prev + 48, filteredSkills.length))}
                className="px-4 py-1.5 rounded bg-surface border border-hairline font-label text-label-sm text-primary hover:bg-surface-subtle"
              >
                Load more ({visibleLimit} of {filteredSkills.length})
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
