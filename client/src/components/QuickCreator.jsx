import React, { useState } from 'react';
import { PenTool, Sparkles, Download, CheckCircle, FileCode } from 'lucide-react';

const SAMPLE_TEMPLATE = `---
name: my-custom-skill
description: Comprehensive guidelines and rules for building resilient services
---

# My Custom Skill

## When to Use This Skill
- Use when designing and implementing application features
- Follow these instructions whenever prompted for architecture guidance

## Core Rules & Instructions
1. Always validate inputs and handle edge cases gracefully.
2. Structure modules with clear single responsibilities.
3. Provide working code snippets with detailed comments.

## Examples
\`\`\`javascript
// Example implementation pattern
export function executeTask(payload) {
  return { status: 'success', data: payload };
}
\`\`\`
`;

export default function QuickCreator({
  targetAgentName,
  targetDirectory,
  onCreateAndInstall
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState(SAMPLE_TEMPLATE);
  const [creating, setCreating] = useState(false);
  const [overwrite, setOverwrite] = useState(true);

  const loadTemplate = () => {
    setName('my-custom-skill');
    setDescription('Comprehensive guidelines and rules for building resilient services');
    setContent(SAMPLE_TEMPLATE);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) return;

    setCreating(true);
    try {
      await onCreateAndInstall({
        name: name.trim(),
        description: description.trim(),
        content: content.trim(),
        targetDirectory,
        overwrite
      });
      setName('');
      setDescription('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="p-5 rounded-2xl bg-[#111827]/80 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PenTool className="w-4 h-4 text-cyan-400" />
              Quick Skill Creator
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Create a custom skill directly and install it instantly into <span className="text-cyan-300 font-semibold">{targetAgentName}</span>.
            </p>
          </div>

          <button
            type="button"
            onClick={loadTemplate}
            className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors duration-detent flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Load Sample Template
          </button>
        </div>

        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Skill Name (Slug)</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. react-performance-tips"
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Brief Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What this skill does and when to use it"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-300">SKILL.md Markdown Content</label>
              <span className="text-[10px] text-slate-500">Supports YAML frontmatter & markdown</span>
            </div>
            <textarea
              rows={14}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-slate-200 font-mono leading-relaxed focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <label className="flex items-center space-x-2 text-xs text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={overwrite}
                onChange={(e) => setOverwrite(e.target.checked)}
                className="rounded bg-slate-950 border-slate-700 text-cyan-500 focus:ring-0"
              />
              <span>Overwrite if already exists</span>
            </label>

            <button
              type="submit"
              disabled={creating || !name.trim() || !content.trim()}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-semibold text-xs shadow-lg shadow-cyan-500/25 transition-colors duration-detent flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {creating ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Creating & Installing...</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>Create & Install into {targetAgentName}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
